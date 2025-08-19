import React, { useState, useEffect } from 'react';
import { Upload, Send, Trash2, Bot, User, FileText, Settings, Zap, Brain, Sparkles, MessageCircle } from 'lucide-react';
import axios from 'axios';

const DocumentChat = () => {
  const [file, setFile] = useState(null);
  const [query, setQuery] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [models, setModels] = useState([]);
  const [currentModel, setCurrentModel] = useState('gemma:2b');
  const [documents, setDocuments] = useState([]);
  const [healthStatus, setHealthStatus] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [activeTab, setActiveTab] = useState('chat');

  // Fetch models, documents, and health status on mount
  useEffect(() => {
    // Fetch models
    axios.get('http://localhost:5000/models')
      .then(response => {
        setModels(response.data.models);
        setCurrentModel(response.data.current);
      })
      .catch(() => setError('Failed to fetch models'));

    // Fetch documents
    axios.get('http://localhost:5000/documents')
      .then(response => setDocuments(response.data.documents))
      .catch(() => setError('Failed to fetch documents'));

    // Check health
    axios.get('http://localhost:5000/health')
      .then(response => setHealthStatus(`Backend: ${response.data.status}, Model: ${response.data.model}`))
      .catch(() => setHealthStatus('Backend unavailable'));
  }, []);

  // Handle file selection
  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && ['application/pdf', 'text/plain', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(selectedFile.type)) {
      setFile(selectedFile);
      setError('');
    } else {
      setError('Please upload a PDF, TXT, or DOCX file.');
      setFile(null);
    }
  };

  // Handle file upload
  const handleUpload = async () => {
    if (!file) {
      setError('No file selected.');
      return;
    }
    setUploading(true);
    setError('');
    setSuccess('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post('http://localhost:5000/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSuccess(response.data.message);
      setChatHistory([...chatHistory, { role: 'system', message: response.data.message }]);
      setDocuments(response.data.documents);
      setFile(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Error uploading file.');
    } finally {
      setUploading(false);
    }
  };

  // Handle query submission
  const handleQuerySubmit = async () => {
    if (!query.trim()) {
      setError('Please enter a query.');
      return;
    }

    setChatHistory([...chatHistory, { role: 'user', message: query }]);
    setIsTyping(true);
    setError('');

    try {
      const response = await axios.post('http://localhost:5000/query', { query });
      setChatHistory([...chatHistory, { role: 'user', message: query }, { role: 'bot', message: response.data.response }]);
      setQuery('');
    } catch (err) {
      setError(err.response?.data?.error || 'Error processing query.');
      setChatHistory([...chatHistory, { role: 'user', message: query }, { role: 'bot', message: 'Error processing query.' }]);
    } finally {
      setIsTyping(false);
    }
  };

  // Handle model change
  const handleModelChange = async (model) => {
    try {
      const response = await axios.post('http://localhost:5000/set_model', { model });
      setCurrentModel(model);
      setSuccess(response.data.message);
      setChatHistory([...chatHistory, { role: 'system', message: response.data.message }]);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to switch model.');
    }
  };

  // Handle clear history
  const handleClearHistory = async () => {
    try {
      const response = await axios.post('http://localhost:5000/clear_history');
      setChatHistory([]);
      setSuccess(response.data.message);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to clear history.');
    }
  };

  // Handle Enter key for query submission
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleQuerySubmit();
    }
  };

  const TypingIndicator = () => (
    <div className="flex items-center space-x-2">
      <div className="flex space-x-1">
        <div className="w-2 h-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
        <div className="w-2 h-2 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
        <div className="w-2 h-2 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
      </div>
      <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-600 text-sm font-medium">
        AI is thinking...
      </span>
    </div>
  );

  return (
    <div className="h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex">
      {/* Floating Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-20 w-72 h-72 bg-gradient-to-r from-blue-400/20 to-purple-600/20 rounded-full blur-3xl animate-float"></div>
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-gradient-to-r from-pink-400/20 to-red-600/20 rounded-full blur-3xl animate-float-delayed"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-gradient-to-r from-cyan-400/15 to-blue-600/15 rounded-full blur-3xl animate-pulse"></div>
      </div>

      {/* Left Panel - Controls */}
      <div className="w-96 bg-white/80 backdrop-blur-xl border-r border-gray-200/50 shadow-2xl relative z-10">
        {/* Header */}
        <div className="p-6 border-b border-gray-200/50">
          <div className="flex items-center space-x-3 mb-4">
            <div className="relative">
              <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl flex items-center justify-center shadow-lg">
                <Brain className="w-6 h-6 text-white" />
              </div>
              <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white animate-pulse"></div>
            </div>
            <div>
              <h1 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-600">
                DocuMind AI
              </h1>
              <p className="text-sm text-gray-600">{healthStatus}</p>
            </div>
          </div>
          
          {/* Tab Navigation */}
          <div className="flex bg-gray-100/80 rounded-xl p-1">
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex-1 flex items-center justify-center space-x-2 py-2 px-3 rounded-lg transition-all duration-300 ${
                activeTab === 'chat' 
                  ? 'bg-white shadow-lg text-purple-600' 
                  : 'text-gray-600 hover:text-purple-600'
              }`}
            >
              <MessageCircle className="w-4 h-4" />
              <span className="text-sm font-medium">Chat</span>
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex-1 flex items-center justify-center space-x-2 py-2 px-3 rounded-lg transition-all duration-300 ${
                activeTab === 'settings' 
                  ? 'bg-white shadow-lg text-purple-600' 
                  : 'text-gray-600 hover:text-purple-600'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span className="text-sm font-medium">Settings</span>
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'chat' ? (
            <>
              {/* Quick Actions */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-gray-700 flex items-center space-x-2">
                  <Zap className="w-4 h-4 text-yellow-500" />
                  <span>Quick Actions</span>
                </h3>
                <button
                  onClick={handleClearHistory}
                  className="w-full flex items-center space-x-3 p-4 bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-2xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
                >
                  <Trash2 className="w-5 h-5" />
                  <span className="font-medium">Clear Chat History</span>
                </button>
              </div>

              {/* File Upload */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-gray-700 flex items-center space-x-2">
                  <Upload className="w-4 h-4 text-blue-500" />
                  <span>Upload Document</span>
                </h3>
                
                <div className="relative group">
                  <input
                    type="file"
                    accept=".pdf,.txt,.docx"
                    onChange={handleFileChange}
                    className="hidden"
                    id="file-upload"
                  />
                  <label
                    htmlFor="file-upload"
                    className="flex flex-col items-center justify-center w-full p-8 border-2 border-dashed border-purple-300 rounded-2xl cursor-pointer hover:border-purple-500 transition-all duration-300 bg-gradient-to-br from-purple-50 to-pink-50 group-hover:from-purple-100 group-hover:to-pink-100"
                  >
                    <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300">
                      <Upload className="w-8 h-8 text-white" />
                    </div>
                    <p className="text-center">
                      {file ? (
                        <span className="text-purple-700 font-medium">{file.name}</span>
                      ) : (
                        <>
                          <span className="text-gray-700 font-medium">Drop files here or click</span>
                          <br />
                          <span className="text-gray-500 text-sm">PDF, TXT, DOCX supported</span>
                        </>
                      )}
                    </p>
                  </label>
                </div>

                <button
                  onClick={handleUpload}
                  disabled={uploading || !file}
                  className={`w-full py-4 px-6 rounded-2xl font-semibold transition-all duration-300 shadow-lg ${
                    uploading || !file
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:shadow-xl transform hover:scale-105'
                  }`}
                >
                  {uploading ? (
                    <div className="flex items-center justify-center space-x-3">
                      <div className="w-5 h-5 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Processing...</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center space-x-2">
                      <Sparkles className="w-5 h-5" />
                      <span>Upload & Process</span>
                    </div>
                  )}
                </button>
              </div>

             
            </>
          ) : (
            /* Settings Tab */
            <div className="space-y-6">
              {/* Model Selection */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-gray-700 flex items-center space-x-2">
                  <Brain className="w-4 h-4 text-purple-500" />
                  <span>AI Model</span>
                </h3>
                <select
                  value={currentModel}
                  onChange={(e) => handleModelChange(e.target.value)}
                  className="w-full p-4 bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-purple-500/20 text-gray-700 font-medium transition-all duration-300"
                >
                  {models.map((model) => (
                    <option key={model} value={model}>{model}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col relative z-10">
        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-8">
          {chatHistory.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center max-w-2xl">
                <div className="relative mb-8">
                  <div className="w-32 h-32 bg-gradient-to-r from-purple-600 to-pink-600 rounded-3xl flex items-center justify-center mx-auto shadow-2xl animate-pulse">
                    <Brain className="w-16 h-16 text-white" />
                  </div>
                  <div className="absolute -top-4 -right-4 w-12 h-12 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center animate-bounce">
                    <Sparkles className="w-6 h-6 text-white" />
                  </div>
                </div>
                <h2 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-600 mb-4">
                  Welcome to DocuMind AI
                </h2>
                <p className="text-xl text-gray-600 mb-8">
                  Upload your documents and start an intelligent conversation with your content
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
                  <div className="p-6 bg-white/60 backdrop-blur-lg rounded-2xl border border-white/50 shadow-xl">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center mb-3">
                      <Upload className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="font-semibold text-gray-800 mb-2">Upload Documents</h3>
                    <p className="text-sm text-gray-600">Drag & drop your PDFs, Word docs, or text files</p>
                  </div>
                  <div className="p-6 bg-white/60 backdrop-blur-lg rounded-2xl border border-white/50 shadow-xl">
                    <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center mb-3">
                      <MessageCircle className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="font-semibold text-gray-800 mb-2">Ask Questions</h3>
                    <p className="text-sm text-gray-600">Chat naturally about your document content</p>
                  </div>
                  <div className="p-6 bg-white/60 backdrop-blur-lg rounded-2xl border border-white/50 shadow-xl">
                    <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center mb-3">
                      <Sparkles className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="font-semibold text-gray-800 mb-2">Get Insights</h3>
                    <p className="text-sm text-gray-600">Receive intelligent analysis and summaries</p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-6">
              {chatHistory.map((chat, index) => (
                <div key={index} className={`flex ${chat.role === 'user' ? 'justify-end' : 'justify-start'} animate-message-slide-in`} style={{ animationDelay: `${index * 0.1}s` }}>
                  <div className={`flex items-start space-x-4 max-w-[80%] ${chat.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}>
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg flex-shrink-0 ${
                      chat.role === 'user' 
                        ? 'bg-gradient-to-r from-blue-600 to-purple-600' 
                        : chat.role === 'bot'
                        ? 'bg-gradient-to-r from-green-500 to-emerald-500'
                        : 'bg-gradient-to-r from-gray-500 to-gray-600'
                    }`}>
                      {chat.role === 'user' ? (
                        <User className="w-6 h-6 text-white" />
                      ) : (
                        <Bot className="w-6 h-6 text-white" />
                      )}
                    </div>
                    
                    <div className={`px-6 py-4 rounded-3xl shadow-lg backdrop-blur-lg border ${
                      chat.role === 'user'
                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white border-blue-500/30'
                        : 'bg-white/80 text-gray-800 border-gray-200/50'
                    }`}>
                      <p className="leading-relaxed">{chat.message}</p>
                    </div>
                  </div>
                </div>
              ))}
              
              {isTyping && (
                <div className="flex justify-start animate-message-slide-in">
                  <div className="flex items-start space-x-4 max-w-[80%]">
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg flex-shrink-0 bg-gradient-to-r from-green-500 to-emerald-500">
                      <Bot className="w-6 h-6 text-white" />
                    </div>
                    <div className="px-6 py-4 rounded-3xl shadow-lg backdrop-blur-lg border bg-white/80 border-gray-200/50">
                      <TypingIndicator />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="p-8 border-t border-gray-200/50 bg-white/40 backdrop-blur-xl">
          <div className="max-w-4xl mx-auto">
            <div className="relative">
              <textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="Ask me anything about your documents..."
                rows="1"
                className="w-full p-6 pr-20 bg-white/80 backdrop-blur-lg border border-gray-200/50 rounded-3xl focus:outline-none focus:ring-4 focus:ring-purple-500/20 focus:border-purple-500/50 resize-none shadow-lg text-gray-800 placeholder-gray-500 transition-all duration-300"
                style={{ minHeight: '72px' }}
              />
              <button
                onClick={handleQuerySubmit}
                disabled={!query.trim() || isTyping}
                className={`absolute right-3 bottom-3 w-12 h-12 rounded-2xl transition-all duration-300 shadow-lg ${
                  query.trim() && !isTyping
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:shadow-xl transform hover:scale-110'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                <Send className="w-5 h-5 mx-auto" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Status Messages */}
      {success && (
        <div className="fixed top-8 right-8 bg-gradient-to-r from-green-500 to-emerald-500 text-white p-4 rounded-2xl shadow-2xl z-50 backdrop-blur-lg animate-slide-down">
          <p className="font-medium">{success}</p>
        </div>
      )}
      {error && (
        <div className="fixed top-8 right-8 bg-gradient-to-r from-red-500 to-pink-500 text-white p-4 rounded-2xl shadow-2xl z-50 backdrop-blur-lg animate-slide-down">
          <p className="font-medium">{error}</p>
        </div>
      )}

      <style jsx>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          33% { transform: translateY(-30px) rotate(120deg); }
          66% { transform: translateY(15px) rotate(240deg); }
        }
        
        @keyframes float-delayed {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          33% { transform: translateY(20px) rotate(-120deg); }
          66% { transform: translateY(-15px) rotate(-240deg); }
        }
        
        @keyframes message-slide-in {
          from { opacity: 0; transform: translateY(20px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        
        @keyframes slide-down {
          from { opacity: 0; transform: translateY(-20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        .animate-float {
          animation: float 20s ease-in-out infinite;
        }
        
        .animate-float-delayed {
          animation: float-delayed 25s ease-in-out infinite;
        }
        
        .animate-message-slide-in {
          animation: message-slide-in 0.5s ease-out forwards;
          opacity: 0;
        }
        
        .animate-slide-down {
          animation: slide-down 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};

export default DocumentChat;