import { useState } from 'react';
import {fromCognitoIdentityPool} from "@aws-sdk/credential-providers";
import { S3Client, PutObjectCommand, HeadObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import './App.css';

const REGION = '';
const clienteS3 = new S3Client({
  region: REGION,
  credentials: fromCognitoIdentityPool({
    clientConfig: { region: REGION }, 
    identityPoolId: ''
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
  const [mostrarBotaoDownload, setMostrarBotaoDownload] = useState(false);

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

  const handleBuscar = async () => {
    if (!chaveS3.trim()) {
      mostrarStatusBusca('Por favor, digite uma chave S3', 'error');
      return;
    }

    await verificarStatusArquivoS3(chaveS3);
  };

  const verificarStatusArquivoS3 = async (chave) => {
    mostrarStatusBusca('Verificando S3 para arquivo convertido...', 'checking');
    setMostrarBotaoDownload(false);

    try {
      const comando = new HeadObjectCommand({
        Bucket: BUCKET_SAIDA,
        Key: chave
      });

      const dados = await clienteS3.send(comando);
      const dataModificacao = dados.LastModified.toLocaleString('pt-BR');
      
      mostrarStatusBusca(`Arquivo encontrado! Última modificação: ${dataModificacao}`, 'found');
      setMostrarBotaoDownload(true);
    } catch (erro) {
      console.error('Erro completo:', erro);
      console.error('Nome do erro:', erro.name);
      console.error('Código do erro:', erro.$metadata?.httpStatusCode);
      
      if (erro.name === 'NotFound' || erro.$metadata?.httpStatusCode === 404) {
        mostrarStatusBusca('Arquivo não encontrado. A conversão pode ainda estar em andamento.', 'not-found');
      } else if (erro.name === 'Forbidden' || erro.$metadata?.httpStatusCode === 403) {
        mostrarStatusBusca('Acesso negado. Verifique as permissões do bucket e credenciais AWS.', 'error');
      } else {
        mostrarStatusBusca(`Erro: ${erro.message}`, 'error');
      }
    }
  };

  const handleDownload = async () => {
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
      mostrarStatusBusca(`Erro ao baixar: ${erro.message}`, 'error');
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
            <button className="btn-search" onClick={handleBuscar}>
              Verificar Status
            </button>
          </div>
          {statusBusca.mensagem && (
            <div className={`search-status ${statusBusca.tipo}`}>
              {statusBusca.mensagem}
            </div>
          )}
          {mostrarBotaoDownload && (
            <button className="btn-download" onClick={handleDownload}>
              Baixar Arquivo JSON
            </button>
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
