# Portfólio — Carlos Victor Albino Gaspar

Portfólio pessoal de desenvolvedor web full-stack. Feito em **HTML, CSS e JavaScript puro**: não usa framework, não precisa de build nem de instalar nada.

## Como rodar

Abra o `index.html` no navegador, ou use a extensão **Live Server** do VS Code para recarregar sozinho a cada alteração.

## Estrutura

```
portifolio/
├── index.html            # Esqueleto semântico da página (sem conteúdo fixo)
├── css/
│   └── style.css         # Estilos organizados em 15 seções numeradas
├── js/
│   ├── data.js           # ✏️ CONTEÚDO: textos, projetos, links (edite aqui)
│   ├── utils.js          # Funções auxiliares (seletores, escape de HTML)
│   ├── icons.js          # Ícones SVG
│   ├── render.js         # Transforma os dados em HTML, uma função por seção
│   ├── effects.js        # Interações: menu, animações, filtro, formulário
│   └── main.js           # Ponto de entrada: renderiza e depois ativa os efeitos
└── assets/
    ├── img/foto.png      # Foto de perfil
    └── docs/curriculo.pdf
```

### Arquitetura

- **Separação de responsabilidades:** os dados (`data.js`), a renderização (`render.js`) e o comportamento (`effects.js`) ficam em arquivos diferentes. Para mudar um texto você não mexe em lógica nenhuma.
- **Namespace `window.App`:** cada módulo se registra em `App.*` dentro de uma IIFE, para não poluir o escopo global. Os scripts carregam com `defer`, na ordem `data → utils → icons → render → effects → main`.
- **Segurança:** todo texto passa por `escapeHTML` antes de ir para a página (proteção contra XSS), e os links externos usam `rel="noopener"`.
- **Acessibilidade:** link "pular para o conteúdo", labels nos campos, `aria-*` no menu e nos filtros, foco visível no teclado e respeito ao `prefers-reduced-motion`.
- **Performance:** `IntersectionObserver` no lugar de cálculos a cada scroll, listener de scroll `passive`, imagens com `loading="lazy"` e nenhuma dependência externa além das fontes.

## Como personalizar

Tudo fica em [`js/data.js`](js/data.js):

| O que                      | Campo                                    |
| -------------------------- | ---------------------------------------- |
| Adicionar ou editar projeto | `projetos` (copie um bloco existente)    |
| Botão "Ver site" no card   | `demo` do projeto (link do site no ar)   |
| Print do projeto           | `imagem` do projeto (ex.: `assets/img/loja.png`) |
| Mostrar botão do GitHub    | `mostrarCodigo: true`                    |
| Cores do tema              | variáveis em `:root`, no `css/style.css` |

## Publicação

Por ser um site estático, dá para publicar de graça no **GitHub Pages**, na **Vercel** ou na **Netlify**: basta subir a pasta.
