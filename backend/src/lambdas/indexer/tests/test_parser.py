from ..parser import DocumentParser

# run from the current directory: pytest -v -s test_parser.py

def test_prepare_pdf():
    chunks = DocumentParser().chunk_pdf("./resources/test_text.pdf")
    assert len(chunks) == 3, "No chunks were loaded from the PDF."
    assert chunks[0].metadata['total_pages'] == 2, "2 pages found in the pdf"
    assert chunks[0].metadata['page'] == 0, "first chunk should start at page 0"
    assert chunks[0].metadata['page_label'] == '1', "First chunk's page label is incorrect."
    assert chunks[0].metadata['start_index'] == 0, "First chunk's start index is incorrect."

