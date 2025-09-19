import { useState, useRef } from 'react';
import axios from 'axios';

function App() {
  const [file, setFile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.type === 'application/pdf') {
      setFile(selectedFile);
      setError('');
    } else {
      setFile(null);
      setError('Please select a valid PDF file.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a file to analyze.');
      return;
    }

    setIsLoading(true);
    setError('');
    setAnalysis(null);

    const formData = new FormData();
    formData.append('document', file);

    try {
      const response = await axios.post('http://localhost:5001/api/analyze', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setAnalysis(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'An unexpected error occurred.');
      console.error('Analysis failed:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnalyzeAnother = () => {
    setFile(null);
    setAnalysis(null);
    setError('');
    if(fileInputRef.current) {
        fileInputRef.current.value = "";
    }
  };

  return (
    <div className="bg-gray-100 min-h-screen flex items-center justify-center font-sans p-4">
      <div className="w-full max-w-4xl mx-auto">
        <header className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900">LLM Document Analyzer</h1>
            <p className="text-lg text-gray-600 mt-2">Upload a PDF to classify its type and detect missing information.</p>
        </header>

        <main>
          {analysis ? (
            <ResultsScreen analysis={analysis} onAnalyzeAnother={handleAnalyzeAnother} />
          ) : (
            <UploadScreen 
              handleSubmit={handleSubmit}
              handleFileChange={handleFileChange}
              fileInputRef={fileInputRef}
              file={file}
              isLoading={isLoading}
              error={error}
            />
          )}
        </main>
      </div>
    </div>
  );
}

const UploadScreen = ({ handleSubmit, handleFileChange, fileInputRef, file, isLoading, error }) => (
  <div className="bg-white rounded-lg shadow-xl p-8 w-full transition-all duration-300">
    <form onSubmit={handleSubmit}>
      <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-indigo-500 transition-colors" onClick={() => fileInputRef.current && fileInputRef.current.click()}>
        <input type="file" ref={fileInputRef} className="hidden" accept=".pdf" onChange={handleFileChange} />
        <div className="flex flex-col items-center">
          <svg className="w-16 h-16 text-gray-400 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m.75 12l3 3m0 0l3-3m-3 3v-6m-1.5-9H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
          </svg>
          {file ? 
            <p className="text-lg font-semibold text-indigo-600">{file.name}</p> :
            <p className="text-lg font-semibold text-gray-700">Drag & drop or click to upload</p>
          }
        </div>
      </div>

      {error && <p className="text-red-500 text-center mt-4">{error}</p>}

      <div className="mt-6 flex justify-center">
        <button type="submit" disabled={isLoading || !file} className="bg-indigo-600 text-white font-bold py-3 px-8 rounded-lg hover:bg-indigo-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center">
          {isLoading ? (
            <>
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Analyzing...
            </>
          ) : 'Analyze Document'}
        </button>
      </div>
    </form>
  </div>
);

const ResultsScreen = ({ analysis, onAnalyzeAnother }) => (
    <div className="bg-white rounded-lg shadow-xl p-8 w-full animate-fade-in">
        <div className="flex justify-between items-start mb-6">
            <h2 className="text-3xl font-bold text-gray-900">Analysis Report</h2>
            <button onClick={onAnalyzeAnother} className="bg-gray-200 text-gray-800 font-bold py-2 px-4 rounded-lg hover:bg-gray-300 transition-colors">
                Analyze Another
            </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-6">
                <InfoCard label="Document Name" value={analysis.fileName} />
                <InfoCard label="Detected Type" value={analysis.documentType} />
                <InfoCard label="Status" value={analysis.status} statusColor={analysis.status.includes('Missing') ? 'text-red-600' : 'text-green-600'} />
            </div>

            <div className="space-y-6">
                {analysis.missingFields && analysis.missingFields.length > 0 && (
                    <div>
                        <h3 className="font-semibold text-gray-500 uppercase tracking-wider">Missing Critical Fields</h3>
                        <ul className="list-disc list-inside mt-2 space-y-1 text-red-600 bg-red-50 p-4 rounded-lg">
                            {analysis.missingFields.map(field => (
                                <li key={field} className="font-medium">{field.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</li>
                            ))}
                        </ul>
                    </div>
                )}
                 <div>
                    <h3 className="font-semibold text-gray-500 uppercase tracking-wider">Recommendations</h3>
                    <p className="mt-2 text-gray-800 bg-green-50 border-l-4 border-green-500 p-4 rounded-r-lg">{analysis.recommendations}</p>
                </div>
            </div>
        </div>

        <div className="mt-8 border-t pt-6">
            <details>
                <summary className="font-semibold text-gray-600 cursor-pointer text-lg">View Extracted Text</summary>
                <textarea value={analysis.extractedText} readOnly className="w-full h-64 mt-2 p-3 border border-gray-300 rounded-lg bg-gray-50 text-sm font-mono"></textarea>
            </details>
        </div>
    </div>
);

const InfoCard = ({ label, value, statusColor = 'text-gray-900' }) => (
  <div>
    <h3 className="font-semibold text-gray-500 uppercase tracking-wider">{label}</h3>
    <p className={`text-xl font-medium ${statusColor}`}>{value}</p>
  </div>
);

export default App;
