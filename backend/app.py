from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import requests
from langchain_community.llms import Ollama
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_community.document_loaders import PyPDFLoader, TextLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import Chroma
from langchain.chains import ConversationalRetrievalChain
from docx import Document as DocxDocument
from io import StringIO
import tempfile

app = Flask(__name__)
CORS(app)

UPLOAD_FOLDER = 'Uploads'
VECTOR_DB_FOLDER = 'vector_db'
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Initialize embeddings
embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")

# Global variables
current_model = "gemma:2b"  # Default model
llm = Ollama(model=current_model)
vectorstore = None
chat_history = []
qa_chain = None

def init_vectorstore():
    global vectorstore, qa_chain
    if vectorstore is None:
        vectorstore = Chroma(
            persist_directory=VECTOR_DB_FOLDER,
            embedding_function=embeddings,
            collection_name="documents"
        )
        qa_chain = ConversationalRetrievalChain.from_llm(
            llm=llm,
            retriever=vectorstore.as_retriever(search_kwargs={"k": 3}),
            return_source_documents=True
        )

def ingest_document(file_path, file_type):
    try:
        init_vectorstore()
        
        if file_type == 'pdf':
            loader = PyPDFLoader(file_path)
            documents = loader.load()
        elif file_type == 'txt':
            loader = TextLoader(file_path)
            documents = loader.load()
        elif file_type == 'docx':
            # Fixed DOCX processing
            doc = DocxDocument(file_path)
            text = "\n".join([para.text for para in doc.paragraphs if para.text.strip()])
            
            # Create a temporary text file
            with tempfile.NamedTemporaryFile(mode='w', delete=False, suffix='.txt', encoding='utf-8') as temp_file:
                temp_file.write(text)
                temp_path = temp_file.name
            
            loader = TextLoader(temp_path, encoding='utf-8')
            documents = loader.load()
            
            # Clean up temp file
            os.unlink(temp_path)
        else:
            return False
        
        if not documents or not documents[0].page_content.strip():
            return False
            
        text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
        chunks = text_splitter.split_documents(documents)
        
        if chunks:
            vectorstore.add_documents(chunks)
            vectorstore.persist()
            return True
        return False
        
    except Exception as e:
        print(f"Error ingesting document: {e}")
        return False

@app.route('/upload', methods=['POST'])
def upload_document():
    try:
        if 'file' not in request.files:
            return jsonify({"error": "No file part"}), 400
            
        file = request.files['file']
        if file.filename == '':
            return jsonify({"error": "No selected file"}), 400
            
        file_type = file.filename.split('.')[-1].lower()
        if file_type not in ['pdf', 'txt', 'docx']:
            return jsonify({"error": "Unsupported file type"}), 400
            
        file_path = os.path.join(UPLOAD_FOLDER, file.filename)
        file.save(file_path)
        
        success = ingest_document(file_path, file_type)
        if success:
            documents = os.listdir(UPLOAD_FOLDER)
            return jsonify({"message": "Document uploaded and ingested successfully", "documents": documents}), 200
        else:
            return jsonify({"error": "Document ingestion failed"}), 500
            
    except Exception as e:
        return jsonify({"error": f"Upload failed: {str(e)}"}), 500

@app.route('/documents', methods=['GET'])
def get_documents():
    try:
        documents = os.listdir(UPLOAD_FOLDER)
        return jsonify({"documents": documents, "count": len(documents)}), 200
    except Exception as e:
        return jsonify({"error": f"Failed to get documents: {str(e)}"}), 500

# Fixed endpoint - changed from /ask to /query to match frontend
@app.route('/query', methods=['POST'])
def ask_question():
    try:
        init_vectorstore()
        data = request.json
        
        # Support both 'query' and 'question' keys
        question = data.get('query') or data.get('question')
        if not question:
            return jsonify({"error": "No query provided"}), 400
            
        if qa_chain is None:
            return jsonify({"error": "No documents uploaded yet"}), 400
            
        result = qa_chain({"question": question, "chat_history": chat_history})
        answer = result['answer']
        chat_history.append((question, answer))
        
        # Return response in format expected by frontend
        return jsonify({"response": answer, "history": chat_history}), 200
        
    except Exception as e:
        return jsonify({"error": f"Query failed: {str(e)}"}), 500

@app.route('/models', methods=['GET'])
def get_models():
    try:
        response = requests.get('http://localhost:11434/api/tags')
        if response.status_code == 200:
            models_data = response.json()
            models = [model['name'] for model in models_data.get('models', []) 
                     if 'gemma' in model['name'].lower()]
            return jsonify({"models": models, "current": current_model}), 200
        else:
            return jsonify({"error": "Failed to fetch models from Ollama"}), 500
    except Exception as e:
        return jsonify({"error": "Ollama not running or not accessible"}), 500

@app.route('/set_model', methods=['POST'])
def set_model():
    global current_model, llm, qa_chain
    try:
        data = request.json
        model = data.get('model')
        if not model:
            return jsonify({"error": "No model specified"}), 400
            
        current_model = model
        llm = Ollama(model=current_model)
        
        if vectorstore is not None:
            qa_chain = ConversationalRetrievalChain.from_llm(
                llm=llm,
                retriever=vectorstore.as_retriever(search_kwargs={"k": 3}),
                return_source_documents=True
            )
            
        return jsonify({"message": f"Model switched to {model}"}), 200
    except Exception as e:
        return jsonify({"error": f"Failed to switch model: {str(e)}"}), 500

@app.route('/clear_history', methods=['POST'])
def clear_history():
    global chat_history
    chat_history = []
    return jsonify({"message": "Chat history cleared"}), 200

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy", "model": current_model}), 200

if __name__ == '__main__':
    init_vectorstore()
    app.run(debug=True, host='0.0.0.0', port=5000)