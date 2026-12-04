from pharma_molecule import validate_smiles


def test_validate_smiles_accepts_common_chemical_notation():
    assert validate_smiles("CC(=O)Oc1ccccc1C(=O)O") == "CC(=O)Oc1ccccc1C(=O)O"
    assert validate_smiles("N[C@@H](C)C(=O)O") == "N[C@@H](C)C(=O)O"


def test_validate_smiles_trims_outer_whitespace():
    assert validate_smiles("  CCO  ") == "CCO"


def test_validate_smiles_rejects_urls_and_control_characters():
    for value in ("https://example.com", "CCO\nGET /", "C C O", ""):
        try:
            validate_smiles(value)
        except ValueError:
            continue
        raise AssertionError(f"Expected invalid SMILES to be rejected: {value!r}")


def test_validate_smiles_enforces_length_limit():
    try:
        validate_smiles("C" * 2001)
    except ValueError:
        return
    raise AssertionError("Expected overlong SMILES to be rejected")
