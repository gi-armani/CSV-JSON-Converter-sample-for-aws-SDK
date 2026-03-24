# Conversor CSV para JSON - React

Aplicativo React para converter arquivos CSV em JSON usando AWS S3.

## Instalação

```bash
npm install
```

## Configuração

Edite `src/App.js` e substitua as credenciais AWS:

```javascript
const clienteS3 = new S3Client({
  region: 'us-east-1',
  credentials: {
    accessKeyId: 'SUA_ACCESS_KEY_ID',
    secretAccessKey: 'SUA_SECRET_ACCESS_KEY',
    sessionToken: 'SEU_SESSION_TOKEN' // Opcional
  }
});
```

## Executar

```bash
npm start
```

O aplicativo abrirá automaticamente em `http://localhost:3000`

## Build para Produção

```bash
npm run build
```

## Vantagens do React vs HTML Puro

1. **Bundler incluído**: Create React App já vem com Webpack configurado
2. **Imports diretos**: Basta importar o AWS SDK sem configuração extra
3. **Estado gerenciado**: React hooks facilitam o gerenciamento de estado
4. **Componentização**: Código mais organizado e reutilizável
5. **Hot reload**: Mudanças aparecem instantaneamente durante desenvolvimento

## Nota de Segurança

Nunca exponha credenciais AWS em código frontend em produção. Use AWS Cognito ou um backend para gerenciar credenciais de forma segura.
