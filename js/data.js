/**
 * =============================================================================
 *  data.js — CONTEÚDO DO PORTFÓLIO
 * =============================================================================
 *  Único arquivo que você precisa editar para mudar textos, projetos e links.
 *  Nenhuma lógica fica aqui: só dados. Os outros arquivos leem este objeto
 *  e montam a página sozinhos.
 *
 *  Para adicionar um projeto, copie um bloco de `projetos` e altere os campos.
 * =============================================================================
 */

/**
 * @typedef {Object} Projeto
 * @property {string}   titulo     Nome exibido no card.
 * @property {string}   descricao  Resumo curto do que o sistema faz.
 * @property {string[]} tags       Tecnologias (também viram os filtros).
 * @property {string}   imagem     Caminho do print (vazio = fundo colorido).
 * @property {string}   github     Link do repositório.
 * @property {string}   demo       Link do site no ar (vazio = sem botão).
 */

// Namespace global da aplicação: todos os módulos se registram aqui,
// evitando poluir o escopo global com dezenas de variáveis soltas.
window.App = window.App || {};

window.App.data = Object.freeze({
  // ---------------------------------------------------------------------------
  // Identidade
  // ---------------------------------------------------------------------------
  nome: "Carlos Victor",
  nomeCompleto: "Carlos Victor Albino Gaspar",
  iniciais: "CG", // usadas só se a foto não carregar
  cargo: "Desenvolvedor Web Full-Stack",
  localizacao: "Praia Grande, SP",
  foto: "assets/img/foto.png",
  curriculo: "assets/docs/curriculo.pdf",

  // Frases que alternam no efeito de "digitação" do topo da página.
  frasesDigitando: [
    "Desenvolvedor Web Full-Stack",
    "Python & Flask no back-end",
    "JavaScript / TypeScript",
    "Apps mobile com Flutter",
  ],

  resumo:
    "Estudante de Análise e Desenvolvimento de Sistemas que já coloca sistemas reais no ar: lojas virtuais com pagamento online, delivery, gestão de academia e um app de entregas em Flutter.",

  // ---------------------------------------------------------------------------
  // Contato
  // ---------------------------------------------------------------------------
  email: "victorjg10@hotmail.com",
  telefone: "(13) 98186-5074",
  whatsapp: "5513981865074", // formato internacional, só dígitos (DDI + DDD + número)

  redes: {
    github: "https://github.com/Carlosvictoor",
    linkedin: "https://linkedin.com/in/carlosvictorgg",
    instagram: "", // vazio = ícone não aparece
  },

  // ---------------------------------------------------------------------------
  // Preferências de exibição
  // ---------------------------------------------------------------------------
  mostrarCodigo: false, // true = exibe o botão "Código" (GitHub) nos cards

  // ---------------------------------------------------------------------------
  // Seção "Sobre mim" (cada item vira um parágrafo)
  // ---------------------------------------------------------------------------
  sobre: [
    "Sou o Carlos Victor, de Praia Grande (SP), e estou no 4º semestre de Análise e Desenvolvimento de Sistemas na UNISA, com conclusão prevista para 2027.",
    "Desde abril de 2026 desenvolvo, como voluntário, sistemas sob medida para pequenos negócios locais: do levantamento das necessidades até a publicação online. Já entreguei loja virtual com Mercado Pago, sistema de delivery, gestão de academia e site institucional com painel admin.",
    "Também criei o Motoca Premium, um app de entregas em Flutter com backend próprio em TypeScript na Cloudflare, pagamento via PIX e integração com a Saipos.",
    "Busco uma oportunidade de estágio ou júnior para aplicar o que aprendi e evoluir junto com uma equipe.",
  ],

  // Cards de destaque ao lado do "Sobre mim".
  numeros: [
    { valor: "4", label: "Negócios locais atendidos" },
    { valor: "9+", label: "Projetos no GitHub" },
    { valor: "4º", label: "Semestre de ADS na UNISA" },
  ],

  // ---------------------------------------------------------------------------
  // Skills: cada chave vira um card com suas tecnologias
  // ---------------------------------------------------------------------------
  skills: {
    "Linguagens": ["Python", "JavaScript", "TypeScript", "Dart", "Java", "HTML5", "CSS3"],
    "Frameworks": ["Flask", "Node.js", "Express", "Flutter", "PWA"],
    "Banco de dados": ["SQLite", "SQLAlchemy", "Firebase (Firestore)", "Cloudflare D1"],
    "Ferramentas & APIs": ["Git & GitHub", "Render", "Railway", "Cloudflare Workers", "Mercado Pago", "Twilio (WhatsApp)"],
  },

  // ---------------------------------------------------------------------------
  // Projetos
  // ---------------------------------------------------------------------------
  /** @type {Projeto[]} */
  projetos: [
    {
      titulo: "Motoca Premium",
      descricao:
        "App mobile e web de entregas para motoboys e restaurantes: controle de ganhos e gastos, confirmação de entrega por QR code, feed da comunidade, pagamento via PIX com webhook, integração com a Saipos (Open Delivery) e painel admin.",
      tags: ["Flutter", "Firebase", "TypeScript", "Cloudflare", "Mercado Pago"],
      imagem: "",
      github: "https://github.com/Carlosvictoor/motocapremium",
      demo: "",
    },
    {
      titulo: "RDR Imports",
      descricao:
        "Loja virtual com catálogo, carrinho, login de clientes, pagamento online pelo Mercado Pago, avaliações de produtos e painel administrativo.",
      tags: ["Python", "Flask", "SQLAlchemy", "Mercado Pago"],
      imagem: "",
      github: "https://github.com/Carlosvictoor/rdrimports",
      demo: "",
    },
    {
      titulo: "CTC Aranha",
      descricao:
        "Gestão de academia de muay thai: alunos, planos, turmas, mensalidades, dashboard de métricas, relatórios em CSV/PDF, avisos por WhatsApp e instalação no celular como app (PWA).",
      tags: ["Python", "Flask", "Twilio", "PWA", "Railway"],
      imagem: "",
      github: "https://github.com/Carlosvictoor/ctcaranha",
      demo: "",
    },
    {
      titulo: "MJ Porções",
      descricao:
        "Sistema de delivery com cardápio por categorias, checkout com ou sem cadastro, taxa de entrega por bairro e painel admin com pedidos, status da loja e fechamento financeiro.",
      tags: ["Python", "Flask", "SQLite"],
      imagem: "",
      github: "https://github.com/Carlosvictoor/mjporcoes",
      demo: "",
    },
    {
      titulo: "Orbyta Agendamentos",
      descricao:
        "Sistema web de agendamentos com painéis separados para cliente, dono, funcionário e administrador, além de backup dos dados.",
      tags: ["Python", "Flask", "JavaScript", "Render"],
      imagem: "",
      github: "https://github.com/Carlosvictoor/orbyta",
      demo: "",
    },
    {
      titulo: "Elétrica Vallerini",
      descricao:
        "Site institucional de empresa de serviços elétricos com área administrativa protegida por login e envio de imagens.",
      tags: ["Node.js", "Express", "JavaScript"],
      imagem: "",
      github: "https://github.com/Carlosvictoor/braco",
      demo: "",
    },
  ],

  // ---------------------------------------------------------------------------
  // Linha do tempo (experiência + formação)
  // ---------------------------------------------------------------------------
  experiencia: [
    {
      periodo: "abr/2026 — Atual",
      cargo: "Desenvolvedor Web (voluntário)",
      empresa: "Pequenos negócios locais",
      descricao:
        "Sistemas sob medida, sem custo, para negócios da região: RDR Imports, CTC Aranha, MJ Porções e Elétrica Vallerini. Faço do levantamento das necessidades até a publicação online.",
    },
    {
      periodo: "Cursando — conclusão 2027",
      cargo: "Tecnologia em Análise e Desenvolvimento de Sistemas",
      empresa: "Universidade Santo Amaro (UNISA)",
      descricao: "Atualmente no 4º semestre.",
    },
    {
      periodo: "Cursos",
      cargo: "Curso em Vídeo",
      empresa: "HTML5 e CSS3, Java e Python",
      descricao: "Base de desenvolvimento web e lógica de programação.",
    },
  ],
});
