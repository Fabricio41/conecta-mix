# Conecta Mix — loja demonstrativa

MVP de e-commerce fictício para demonstração comercial da F2 Sistemas e Automação. A interface é feita com HTML, CSS e JavaScript nativo, sem framework ou serviço pago.

> **Demonstração:** produtos, preços, estoque e imagens são ilustrativos. O painel não possui autenticação, os dados ficam somente no `localStorage` do navegador e nenhum pedido ou cadastro é enviado a um servidor.

## Executar localmente

1. Abra esta pasta no VS Code.
2. Inicie um servidor estático na raiz do projeto, por exemplo:

   ```bash
   python -m http.server 4173
   ```

3. Acesse `http://localhost:4173` para abrir a loja e `http://localhost:4173/admin.html` para o painel.

Não abra os arquivos diretamente via `file://`: os módulos JavaScript precisam ser servidos por HTTP.

## Publicar na Vercel

Importe a pasta do projeto como um projeto estático na Vercel. Não é necessário comando de build nem configuração de framework; `vercel.json` habilita URLs limpas. O `index.html` é a página inicial e `admin.html` é o painel demonstrativo.

## Funcionalidades

- Busca, filtros de categoria, ordenação e favoritos.
- Catálogo inicial com 30 produtos em 10 categorias; destaques, ofertas e novidades com estoque demonstrativo, preços, imagens e detalhes técnicos.
- Modal de detalhes e carrinho com alteração de quantidades, remoção, limite de estoque e total calculado.
- Finalização e contato por WhatsApp: informe um número de demonstração em **Painel da loja → Dados da loja**. O carrinho abre uma mensagem pré-preenchida; não processa pagamentos.
- Painel demonstrativo com indicadores de estoque, cadastro/edição/exclusão de produtos, gerenciamento de categorias, preços promocionais, banner, dados da loja e upload local de imagens.
- Persistência temporária no `localStorage`, compartilhada entre a loja e o painel no mesmo navegador/origem.
- Layout responsivo, navegação móvel e suporte à preferência por movimento reduzido.

## Estrutura

```text
assets/
  conectamix-banner.jpg     Banner de referência otimizado para carregamento
src/
  admin.js                 Painel, cadastros e configurações
  app.js                   Loja, busca, favoritos, modal e carrinho
  catalog.js               Filtros e cálculos puros do catálogo
  products.js              Categorias, produtos e imagens demonstrativas
  store.js                 Estado inicial e persistência local
tests/
  catalog.test.js          Testes unitários de catálogo e totais
admin.css                  Estilos do painel
admin.html                 Painel demonstrativo
index.html                 Loja
styles.css                 Estilos da loja e elementos compartilhados
vercel.json                Configuração de hospedagem estática
```

## Testes

Requer Node.js 18 ou superior:

```bash
npm test
```

## Próximas integrações

O estado e o catálogo estão separados da interface para facilitar uma futura API em Node.js e banco Neon PostgreSQL. API da OpenAI, agente de atendimento e gerenciamento real de pedidos/vendas não fazem parte deste MVP.

## Imagens e ícones

O banner principal reproduz a imagem de referência fornecida. As imagens dos produtos são ilustrativas e carregadas do Unsplash; ícones usam Lucide via CDN. Para usar sem acesso à internet, forneça imagens locais e inclua uma cópia local de Lucide.
