import { useState } from 'react';
import {fromCognitoIdentityPool} from "@aws-sdk/credential-providers";
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import './App.css';

const REGION = 'us-west-2';
const IDENTITY_POOL_ID = '';

const clienteS3 = new S3Client({
  region: REGION,
  credentials: fromCognitoIdentityPool({
    clientConfig: { region: REGION }, 
    identityPoolId: IDENTITY_POOL_ID
  })
});

const BUCKET_ENTRADA = '';
const BUCKET_SAIDA = '';

function App() {
  const [arquivo, setArquivo] = useState(null);
  const [nomeArquivo, setNomeArquivo] = useState('');
  const [chaveS3, setChaveS3] = useState('');
  const [status, setStatus] = useState({ mensagem: '', tipo: '' });
  const [statusBusca, setStatusBusca] = useState({ mensagem: '', tipo: '' });

  const handleArquivoChange = (e) => {
    const file = e.target.files[0];
    console.log(file)
    if (file) {
      setArquivo(file);
      setNomeArquivo(file.name);
    }
  };

  const handleConverter = async () => {
    if (!arquivo) return;

    try {
      mostrarStatus('Enviando arquivo para S3...', 'success');

      // Converter arquivo para ArrayBuffer
      const arrayBuffer = await arquivo.arrayBuffer();

      const comando = new PutObjectCommand({
        Bucket: BUCKET_ENTRADA,
        Key: arquivo.name,
        Body: arrayBuffer,
        ContentType: 'text/csv'
      });

      await clienteS3.send(comando);

      mostrarStatus('Arquivo enviado! Use a seção de busca para verificar o status da conversão.', 'success');

      const chaveSugerida = arquivo.name.replace('.csv', '.json');
      setChaveS3(chaveSugerida);
    } catch (erro) {
      console.error('Erro ao enviar arquivo:', erro);
      mostrarStatus(`Erro: ${erro.message}`, 'error');
    }
  };

  const handleDownload = async () => {
    if (!chaveS3.trim()) {
      mostrarStatusBusca('Por favor, digite uma chave S3', 'error');
      return;
    }

    try {
      mostrarStatusBusca('Baixando arquivo...', 'checking');

      const comando = new GetObjectCommand({
        Bucket: BUCKET_SAIDA,
        Key: chaveS3
      });

      const resposta = await clienteS3.send(comando);
      const conteudo = await resposta.Body.transformToString();

      const blob = new Blob([conteudo], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = chaveS3.split('/').pop();
      a.click();
      URL.revokeObjectURL(url);

      mostrarStatusBusca('Arquivo baixado com sucesso!', 'found');
    } catch (erro) {
      console.error('Erro ao baixar arquivo:', erro);
      if (erro.name === 'NoSuchKey' || erro.$metadata?.httpStatusCode === 404) {
        mostrarStatusBusca('Arquivo ainda não disponível. A conversão pode estar em andamento, tente novamente em alguns segundos.', 'not-found');
      } else if (erro.name === 'AccessDenied' || erro.$metadata?.httpStatusCode === 403) {
        mostrarStatusBusca('Acesso negado. Verifique as permissões do bucket e credenciais AWS.', 'error');
      } else {
        mostrarStatusBusca(`Erro ao baixar: ${erro.message}`, 'error');
      }
    }
  };

  const mostrarStatus = (mensagem, tipo) => {
    setStatus({ mensagem, tipo });
    setTimeout(() => setStatus({ mensagem: '', tipo: '' }), 3000);
  };

  const mostrarStatusBusca = (mensagem, tipo) => {
    setStatusBusca({ mensagem, tipo });
  };

  return (
    <div className="App">
      <h1 className="main-title">Conversor CSV para JSON</h1>

      <div className="container">
        <div className="upload-section">
          <h2 className="section-title">Iniciar conversão de arquivos</h2>
          <div className="file-input-wrapper">
            <input
              type="file"
              id="arquivoCsv"
              accept=".csv"
              onChange={handleArquivoChange}
              style={{ display: 'none' }}
            />
            <label htmlFor="arquivoCsv" className="file-label">
              Escolher Arquivo CSV
            </label>
            <span className="file-name">{nomeArquivo}</span>
          </div>
          <button
            className="btn-convert"
            onClick={handleConverter}
            disabled={!arquivo}
          >
            Converter para JSON
          </button>
        </div>

        <div className="results-section">
          <h2 className="section-title">Baixar arquivo convertido</h2>
          <div className="search-section">
            <input
              type="text"
              className="s3-key-input"
              placeholder="Digite a chave S3 (ex: dados/saida.json)"
              value={chaveS3}
              onChange={(e) => setChaveS3(e.target.value)}
            />
            <button className="btn-download" onClick={handleDownload}>
              Baixar Arquivo JSON
            </button>
          </div>
          {statusBusca.mensagem && (
            <div className={`search-status ${statusBusca.tipo}`}>
              {statusBusca.mensagem}
            </div>
          )}
        </div>

        {status.mensagem && (
          <div className={`status ${status.tipo}`}>{status.mensagem}</div>
        )}
      </div>
    </div>
  );
}

export default App;
