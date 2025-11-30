import "./App.css";
import { useRef, useState, useEffect } from "react";
import Drop from "./Drop";
import { Document, Page, pdfjs } from "react-pdf";
import { PDFDocument, rgb } from "pdf-lib";
import { blobToURL } from "./utils/Utils";
import PagingControl from "./components/PagingControl";
import { AddSigDialog } from "./components/AddSigDialog";
import { Header } from "./Header";
import { BigButton } from "./components/BigButton";
import DraggableSignature from "./components/DraggableSignature";
import DraggableText from "./components/DraggableText";
import dayjs from "dayjs";

// import pdfjs from "pdfjs-dist";


// pdfjs.GlobalWorkerOptions.workerSrc = window.location.origin + "/pdf.worker.js";

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

// dfjsLib.GlobalWorkerOptions.workerSrc = '//mozilla.github.io/pdf.js/build/pdf.worker.js';

function downloadURI(uri, name) {
  var link = document.createElement("a");
  link.download = name;
  link.href = uri;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function App() {
  const styles = {
    container: {
      maxWidth: 900,
      maxHeight: "90vh",
      margin: "0 auto",
    },
    sigBlock: {
      display: "inline-block",
      border: "1px solid #000",
    },
    documentBlock: {
      maxWidth: 800,
      maxHeight: 1000,
      margin: "20px auto",
      marginTop: 8,
      border: "1px solid #999",
    },
    controls: {
      maxWidth: 800,
      margin: "0 auto",
      marginTop: 8,
    },
  };
  const [pdf, setPdf] = useState(null);
  const [autoDate, setAutoDate] = useState(true);
  const [signatureURL, setSignatureURL] = useState(null);
  const [position, setPosition] = useState(null);
  const [signatureDialogVisible, setSignatureDialogVisible] = useState(false);
  const [textInputVisible, setTextInputVisible] = useState(false);
  const [pageNum, setPageNum] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [pageDetails, setPageDetails] = useState(null);
  const documentRef = useRef(null);



  const handleInsertSignature = async (signBase64) => {
    // debugger;

    console.log("IMAGE base64", signBase64);
    const { originalHeight, originalWidth } = pageDetails;
    const scale = originalWidth / documentRef.current.clientWidth;

    // const y =
    //   documentRef.current.clientHeight -
    //   (position.y -
    //     position.offsetY +
    //     -dcumentRef.current.offsetTop);
    // const x =
    //   position.x -
    //   160 -
    //   position.offsetX -
    //   documentRef.current.offsetLeft;

    // new XY in relation to actual document size
    // const newY =
    //   (y * originalHeight) / documentRef.current.clientHeight;
    // const newX =
    //   (x * originalWidth) / documentRef.current.clientWidth;

    const pdfDoc = await PDFDocument.load(pdf);
    const pages = pdfDoc.getPages();
    const firstPage = pages[pageNum];
    const pngImage = await pdfDoc.embedPng(signBase64);
    const pngDims = pngImage.scale(scale * .3);

    // console.log("PDF  First page", firstPage);
    firstPage.drawImage(pngImage, {
      x: 450,//newX,
      y: 100,//newY,
      width: 100,   //pngDims.width,
      height: 50,  //pngDims.height,
    });

    if (false) {
      firstPage.drawText(
        `Signed ${dayjs().format(
          "M/d/YYYY HH:mm:ss ZZ"
        )}`,
        {
          x: newX,
          y: newY - 10,
          size: 14 * scale,
          color: rgb(0.074, 0.545, 0.262),
        }
      );
    }

    const pdfBytes = await pdfDoc.save();
    const blob = new Blob([new Uint8Array(pdfBytes)]);

    console.log("PDF  pdfBytes ", pdfBytes);
    const URL = await blobToURL(blob);

    setPdf(URL);
    setPosition(null);
    setSignatureURL(null);
  };


  var handleInsertText = async (text) => {
    debugger;
    const { originalHeight, originalWidth } = pageDetails;
    const scale = originalWidth / documentRef.current.clientWidth;

    console.log("PDF Scale", scale);
    var position = { x: 200, y: 200, offsetX: 0, offsetY: 0 };
    const y =
      documentRef.current.clientHeight -
      (position.y +
        (12 * scale) -
        position.offsetY -
        documentRef.current.offsetTop);
    const x =
      position.x -
      166 -
      position.offsetX -
      documentRef.current.offsetLeft;

    // new XY in relation to actual document size
    const newY =
      (y * originalHeight) / documentRef.current.clientHeight;
    const newX =
      (x * originalWidth) / documentRef.current.clientWidth;

    console.log("PDF Scale", scale);

    const pdfDoc = await PDFDocument.load(pdf);

    const pages = pdfDoc.getPages();
    const firstPage = pages[pageNum];

    firstPage.drawText(text, {
      x: 450,//newX,
      y: 100,//newY,
      size: 20 * scale,
    });

    const pdfBytes = await pdfDoc.save();
    const blob = new Blob([new Uint8Array(pdfBytes)]);

    const URL = await blobToURL(blob);
    setPdf(URL);
    setPosition(null);
    setTextInputVisible(false);
  };


  useEffect(() => {
    const fetchTestPdf = async () => {
      try {
        const response = await fetch("https://s29.q4cdn.com/175625835/files/doc_downloads/test.pdf");
        const blob = await response.blob();
        const pdfUrl = await blobToURL(blob);
        setPdf(pdfUrl);
      } catch (error) {
        console.error("Failed to fetch test PDF:", error);
      }
    };

    fetchTestPdf();
    // handleInsertText("Candidate Signature");
  }, []);

  return (
    <div className="min-h-screen bg-gray-100 p-6 font-sans">
      <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-xl p-6">
        {/* Signature Dialog */}
        {signatureDialogVisible && (
          <AddSigDialog
            autoDate={autoDate}
            setAutoDate={setAutoDate}
            onClose={() => setSignatureDialogVisible(false)}
            onConfirm={(url) => {
              handleInsertSignature(url);
              setSignatureDialogVisible(false);
            }}
          />
        )}

        {/* Drop Zone */}
        {!pdf && (
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center mb-6">
            <Drop
              onLoaded={async (files) => {
                const URL = await blobToURL(files[0]);
                setPdf(URL);
              }}
            />
            <p className="text-gray-500 mt-4">Drop a PDF file here</p>
          </div>
        )}

        {/* PDF Viewer & Controls */}
        {pdf && (
          <div className="space-y-6">
            {/* Controls */}
            <div className="flex flex-wrap gap-3 mb-6">
              {!signatureURL && (
                <BigButton
                  marginRight={8}
                  title="Add Signature"
                  onClick={() => setSignatureDialogVisible(true)}
                  className="bg-lime-500 hover:bg-lime-600 text-white font-medium py-2 px-4 rounded"
                />
              )}
              <BigButton
                marginRight={8}
                title="Add Date"
                onClick={() => setTextInputVisible("date")}
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-2 px-4 rounded"
              />
              <BigButton
                marginRight={8}
                title="Add Text"
                onClick={() => handleInsertText("Candidate Signature")}
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-2 px-4 rounded"
              />
              <BigButton
                marginRight={8}
                title="Reset"
                onClick={() => {
                  setTextInputVisible(false);
                  setSignatureDialogVisible(false);
                  setSignatureURL(null);
                  setPdf(null);
                  setTotalPages(0);
                  setPageNum(0);
                  setPageDetails(null);
                }}
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-2 px-4 rounded"
              />
              {pdf && (
                <BigButton
                  marginRight={8}
                  inverted={true}
                  title="Download"
                  onClick={() => downloadURI(pdf, "file.pdf")}
                  className="bg-lime-500 hover:bg-lime-600 text-white font-medium py-2 px-4 rounded"
                />
              )}
            </div>

            {/* Pagination */}
            <PagingControl
              pageNum={pageNum}
              setPageNum={setPageNum}
              totalPages={totalPages}
              className="flex justify-center mt-4"
            />
            {/* PDF Document */}
            <div ref={documentRef} className="border border-gray-200 rounded-lg overflow-hidden">
              <Document
                file={pdf}
                onLoadSuccess={(data) => {
                  setTotalPages(data.numPages);
                }}
              >
                <Page
                  pageNumber={pageNum + 1}
                  width={800}
                  height={100}
                  renderTextLayer={false}
                  AnnotationLayer={false}
                  onLoadSuccess={(data) => {
                    setPageDetails(data);
                  }}
                />
              </Document>
            </div>

          </div>
        )}
      </div>
    </div>

  );
}

export default App;
