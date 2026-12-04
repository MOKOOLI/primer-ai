"""Bounded PubChem lookup for compound 2D depictions and 3D conformers.

The service accepts a SMILES string, resolves it through PubChem PUG REST,
and returns source-linked identifiers plus an optional computed 3D conformer.
A generated conformer is not an experimental structure or a validated pose.
"""
from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from urllib.parse import quote

import requests

PUG = "https://pubchem.ncbi.nlm.nih.gov/rest/pug"
SMILES_RE = re.compile(r"^[A-Za-z0-9@+\-\[\](){},=#$\\/%.*:]+$")
MAX_SMILES_LENGTH = 2000
MAX_JSON_BYTES = 1_000_000
MAX_SDF_BYTES = 4_000_000


class PubChemNotFound(LookupError):
    pass


class PubChemUnavailable(RuntimeError):
    pass


def validate_smiles(value: str) -> str:
    """Accept a bounded SMILES token; PubChem remains the chemical parser."""
    if not isinstance(value, str):
        raise ValueError("SMILES must be text")
    smiles = value.strip()
    if not smiles or len(smiles) > MAX_SMILES_LENGTH or "://" in smiles or not SMILES_RE.fullmatch(smiles):
        raise ValueError("Enter a valid SMILES string (maximum 2,000 characters)")
    return smiles


def _get_bytes(url: str, max_bytes: int, accept: str = "application/json") -> bytes:
    try:
        with requests.get(
            url,
            timeout=(5, 25),
            stream=True,
            allow_redirects=False,
            headers={"Accept": accept, "User-Agent": "BioAIFlow Drug Design Studio"},
        ) as response:
            if response.status_code == 404:
                raise PubChemNotFound("Compound not found in PubChem")
            response.raise_for_status()
            if response.status_code != 200:
                raise PubChemUnavailable("Unexpected PubChem response")
            chunks: list[bytes] = []
            total = 0
            for chunk in response.iter_content(65536):
                total += len(chunk)
                if total > max_bytes:
                    raise PubChemUnavailable("PubChem response exceeds the size limit")
                chunks.append(chunk)
            return b"".join(chunks)
    except PubChemNotFound:
        raise
    except (requests.RequestException, OSError) as exc:
        raise PubChemUnavailable("PubChem is temporarily unavailable") from exc


def load_pubchem_structure(raw_smiles: str) -> dict:
    """Resolve SMILES and return 2D image URL plus optional 3D SDF conformer."""
    smiles = validate_smiles(raw_smiles)
    encoded = quote(smiles, safe="")
    lookup_url = f"{PUG}/compound/smiles/{encoded}/cids/JSON"
    try:
        lookup = json.loads(_get_bytes(lookup_url, MAX_JSON_BYTES))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise PubChemUnavailable("PubChem returned invalid compound data") from exc

    identifiers = lookup.get("IdentifierList", {}).get("CID", []) if isinstance(lookup, dict) else []
    if not identifiers or isinstance(identifiers[0], bool) or not isinstance(identifiers[0], int):
        raise PubChemNotFound("No PubChem compound matched this SMILES")
    cid = identifiers[0]

    properties_url = (
        f"{PUG}/compound/cid/{cid}/property/"
        "MolecularFormula,MolecularWeight,CanonicalSMILES,IsomericSMILES,InChIKey,XLogP,TPSA,HBondDonorCount,HBondAcceptorCount,RotatableBondCount/JSON"
    )
    try:
        properties_payload = json.loads(_get_bytes(properties_url, MAX_JSON_BYTES))
        properties = (properties_payload.get("PropertyTable") or {}).get("Properties") or []
        if not properties or not isinstance(properties[0], dict):
            raise PubChemUnavailable("PubChem returned no compound properties")
        properties = properties[0]
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise PubChemUnavailable("PubChem returned invalid compound properties") from exc

    sdf = ""
    conformer_available = True
    try:
        sdf = _get_bytes(
            f"{PUG}/compound/cid/{cid}/record/SDF?record_type=3d",
            MAX_SDF_BYTES,
            "chemical/x-mdl-sdfile",
        ).decode("utf-8")
        if not sdf.strip() or "M  END" not in sdf:
            raise PubChemUnavailable("PubChem returned an invalid 3D conformer")
    except PubChemNotFound:
        conformer_available = False
    except (PubChemUnavailable, UnicodeDecodeError):
        conformer_available = False

    return {
        "provider": "PubChem",
        "cid": cid,
        "formula": properties.get("MolecularFormula"),
        "molecular_weight": properties.get("MolecularWeight"),
        "canonical_smiles": properties.get("ConnectivitySMILES") or properties.get("CanonicalSMILES"),
        "isomeric_smiles": properties.get("SMILES") or properties.get("IsomericSMILES"),
        "inchikey": properties.get("InChIKey"),
        "xlogp": properties.get("XLogP"),
        "tpsa": properties.get("TPSA"),
        "hbd": properties.get("HBondDonorCount"),
        "hba": properties.get("HBondAcceptorCount"),
        "rotatable_bonds": properties.get("RotatableBondCount"),
        "image_url": f"{PUG}/compound/cid/{cid}/PNG?image_size=large",
        "sdf_3d": sdf if conformer_available else None,
        "conformer_3d_available": conformer_available,
        "compound_url": f"https://pubchem.ncbi.nlm.nih.gov/compound/{cid}",
        "source_url": lookup_url,
        "properties_url": properties_url,
        "retrieved_at": datetime.now(timezone.utc).isoformat(),
        "structure_note": (
            "PubChem 3D conformer is computed; it is not an experimental structure, "
            "protein-bound pose, or docking result."
        ),
    }
