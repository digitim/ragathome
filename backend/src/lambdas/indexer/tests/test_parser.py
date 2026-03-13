from ..parser import DocumentParser

# run from the current directory: pytest -v -s test_parser.py

def test_prepare_pdf():
    test_file_name = "test_text.pdf"
    chunks = DocumentParser("test_bucket").chunk_pdf("./resources/test_text.pdf", test_file_name)
    assert len(chunks) == 3, "No chunks were loaded from the PDF."
    assert chunks[0].metadata['total_pages'] == 2, "2 pages found in the pdf"
    assert chunks[0].metadata['page'] == 0, "first chunk should start at page 0"
    assert chunks[0].metadata['page_label'] == '1', "First chunk's page label is incorrect."
    assert chunks[0].metadata['start_index'] == 0, "First chunk's start index is incorrect."
    assert chunks[0].metadata['source_pdf_file'] == test_file_name, "Source PDF filename should be stored in metadata"
    assert chunks[0].metadata['page_number'] == 1, "Page number should be 1-indexed (page 0 + 1)"

