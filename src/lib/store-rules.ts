// Pure rules of the store, kept free of I/O so they can be tested.

export const TUTORIAL_SECONDS = 60;
/** Version of the store itself, shown in the settings. */
export const STORE_VERSION = "8.6";
export const MIN_REASON_LENGTH = 5;

export type PublishForm = {
  name: string;
  version: string;
  download_url: string;
  description: string;
};

export function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

/** Returns the message to show, or null when the app can be published. */
export function validatePublish(form: PublishForm, hasIcon: boolean): string | null {
  if (!form.name.trim() || !form.version.trim() || !form.download_url.trim()) {
    return "Preencha nome, versão e o link do MediaFire.";
  }
  if (!isHttpUrl(form.download_url)) return "O link precisa começar com http:// ou https://";
  if (!hasIcon) return "Escolha uma foto para ser o ícone do app.";
  return null;
}

export function validateReason(reason: string): string | null {
  return reason.trim().length < MIN_REASON_LENGTH ? "Escreva o motivo (pelo menos 5 letras)." : null;
}

export function validateRating(rating: number): string | null {
  return Number.isInteger(rating) && rating >= 1 && rating <= 5 ? null : "Escolha de 1 a 5 estrelas.";
}

export function displayNameOf(input: {
  displayName?: string | null;
  email?: string | null;
}): string {
  const name = input.displayName?.trim();
  if (name) return name;
  const prefix = input.email?.split("@")[0];
  return prefix || "Usuário";
}

/** Only the owner removes without a reason; an admin removing someone else's app must give one. */
export function removalMode(input: {
  isOwner: boolean;
  isAdmin: boolean;
}): "owner" | "admin" | "none" {
  if (input.isOwner) return "owner";
  if (input.isAdmin) return "admin";
  return "none";
}

/** Sum of the downloads of every app a person has published. */
export function totalDownloads(apps: { downloads: number }[]): number {
  return apps.reduce((sum, app) => sum + Math.max(0, app.downloads), 0);
}

export const ACCENTS = [
  { id: "verde", label: "Verde neon" },
  { id: "azul", label: "Azul" },
  { id: "roxo", label: "Roxo" },
  { id: "rosa", label: "Rosa" },
  { id: "laranja", label: "Laranja" },
  { id: "vermelho", label: "Vermelho" },
  { id: "amarelo", label: "Amarelo" },
  { id: "ciano", label: "Ciano" },
] as const;
export const TEXT_SIZES = [
  { id: "pequeno", label: "Pequeno" },
  { id: "normal", label: "Normal" },
  { id: "grande", label: "Grande" },
  { id: "enorme", label: "Muito grande" },
] as const;

export const PREFERENCE_SECTIONS = [
  { id: "aparencia", title: "Cores e fundo" },
  { id: "formas", title: "Formas, bordas e tamanhos" },
  { id: "botoes", title: "Botões" },
  { id: "texto", title: "Texto e leitura" },
  { id: "movimento", title: "Animações" },
  { id: "barras", title: "Barras e menus" },
  { id: "inicio", title: "Tela inicial" },
  { id: "listas", title: "Listas de apps" },
  { id: "pagina", title: "Página do app" },
] as const;
export type PreferenceSectionId = (typeof PREFERENCE_SECTIONS)[number]["id"];

type Base = { id: string; section: PreferenceSectionId; title: string; hint: string };
export type PreferenceOption =
  | (Base & { kind: "toggle"; default: boolean })
  | (Base & {
      kind: "choice";
      values: readonly { id: string; label: string }[];
      default: string;
    });

const toggle = <Id extends string>(
  section: PreferenceSectionId,
  id: Id,
  title: string,
  hint: string,
  on = true,
) => ({ kind: "toggle", section, id, title, hint, default: on }) as const;

const choice = <Id extends string, const V extends readonly { id: string; label: string }[]>(
  section: PreferenceSectionId,
  id: Id,
  title: string,
  hint: string,
  values: V,
  initial: V[number]["id"],
) => ({ kind: "choice", section, id, title, hint, values, default: initial }) as const;

/**
 * Everything a person can personalize in Ajustes. Each entry becomes a control in its section
 * and a `data-*` attribute on <html> (see preferenceAttribute) that src/styles.css styles.
 */
export const PREFERENCE_OPTIONS = [
  // Cores e fundo
  choice("aparencia", "accent", "Cor da loja", "A cor dos botões e dos destaques.", ACCENTS, "verde"),
  toggle("aparencia", "blackBackground", "Fundo preto", "Fundo totalmente preto em vez de cinza escuro.", false),
  toggle("aparencia", "tintedBackground", "Fundo com a cor da loja", "Dá ao fundo um leve tom da cor escolhida.", false),
  toggle("aparencia", "neonGlow", "Brilho neon", "O brilho em volta dos destaques."),
  toggle("aparencia", "highContrast", "Alto contraste", "Letras mais claras e bordas mais visíveis.", false),
  choice("aparencia", "starColor", "Cor das estrelas", "A cor das estrelas das notas.", [
    { id: "loja", label: "Cor da loja" },
    { id: "amarelo", label: "Amarelo" },
  ], "loja"),
  choice("aparencia", "cardStyle", "Estilo dos cartões", "Como os cartões aparecem sobre o fundo.", [
    { id: "preenchido", label: "Preenchido" },
    { id: "contorno", label: "Só contorno" },
    { id: "elevado", label: "Com sombra" },
  ], "preenchido"),

  // Formas, bordas e tamanhos
  choice("formas", "radius", "Cantos", "O arredondado dos cartões e das fotos.", [
    { id: "retos", label: "Retos" },
    { id: "leve", label: "Pouco redondos" },
    { id: "padrao", label: "Padrão" },
    { id: "redondo", label: "Bem redondos" },
  ], "padrao"),
  choice("formas", "borderWidth", "Espessura das bordas", "As linhas em volta dos cartões e entre os itens.", [
    { id: "nenhuma", label: "Sem bordas" },
    { id: "fina", label: "Finas" },
    { id: "grossa", label: "Grossas" },
  ], "fina"),
  toggle("formas", "coloredBorders", "Bordas coloridas", "As bordas ganham a cor da loja.", false),
  choice("formas", "iconShape", "Formato dos ícones dos apps", "O contorno dos ícones dos apps.", [
    { id: "arredondado", label: "Arredondado" },
    { id: "circulo", label: "Círculo" },
    { id: "quadrado", label: "Quadrado" },
  ], "arredondado"),
  choice("formas", "iconSize", "Tamanho dos ícones dos apps", "Ícones menores ou maiores nas listas.", [
    { id: "pequeno", label: "Pequenos" },
    { id: "normal", label: "Normais" },
    { id: "grande", label: "Grandes" },
  ], "normal"),
  choice("formas", "avatarShape", "Formato da foto de perfil", "A letra que representa cada conta.", [
    { id: "circulo", label: "Círculo" },
    { id: "quadrado", label: "Quadrado" },
  ], "circulo"),
  choice("formas", "density", "Espaço entre as coisas", "Deixa tudo mais junto ou mais espaçado.", [
    { id: "compacto", label: "Compacto" },
    { id: "normal", label: "Normal" },
    { id: "espacoso", label: "Espaçoso" },
  ], "normal"),

  // Botões
  choice("botoes", "buttonShape", "Formato dos botões", "O contorno dos botões da loja.", [
    { id: "pilula", label: "Pílula" },
    { id: "arredondado", label: "Arredondado" },
    { id: "quadrado", label: "Quadrado" },
  ], "pilula"),
  choice("botoes", "buttonSize", "Tamanho dos botões", "Botões menores ou maiores.", [
    { id: "pequeno", label: "Pequenos" },
    { id: "normal", label: "Normais" },
    { id: "grande", label: "Grandes" },
  ], "normal"),
  choice("botoes", "buttonStyle", "Estilo dos botões principais", "Botões cheios de cor ou só com contorno.", [
    { id: "preenchido", label: "Preenchido" },
    { id: "contorno", label: "Só contorno" },
  ], "preenchido"),
  toggle("botoes", "buttonBold", "Texto dos botões em negrito", "Deixa as letras dos botões mais fortes.", false),
  choice("botoes", "downloadSize", "Botão Baixar", "O tamanho do botão de baixar na página do app.", [
    { id: "normal", label: "Normal" },
    { id: "grande", label: "Grande" },
  ], "normal"),
  toggle("botoes", "pressEffect", "Encolher ao tocar", "Os botões dão uma leve apertada quando você toca."),

  // Texto e leitura
  choice("texto", "textSize", "Tamanho do texto", "Letras menores ou maiores.", TEXT_SIZES, "normal"),
  choice("texto", "font", "Letra dos textos", "O tipo de letra dos textos da loja.", [
    { id: "inter", label: "Padrão" },
    { id: "sistema", label: "Do celular" },
    { id: "serifada", label: "Clássica" },
    { id: "mono", label: "Máquina de escrever" },
  ], "inter"),
  choice("texto", "headingFont", "Letra dos títulos", "O tipo de letra dos títulos e nomes.", [
    { id: "grotesk", label: "Padrão" },
    { id: "texto", label: "Igual aos textos" },
    { id: "serifada", label: "Clássica" },
    { id: "mono", label: "Máquina de escrever" },
  ], "grotesk"),
  toggle("texto", "boldText", "Texto em negrito", "Deixa todas as letras mais fortes.", false),
  choice("texto", "lineSpacing", "Espaço entre as linhas", "Mais espaço para ler as descrições.", [
    { id: "normal", label: "Normal" },
    { id: "maior", label: "Maior" },
  ], "normal"),
  choice("texto", "letterSpacing", "Espaço entre as letras", "Afasta um pouco as letras.", [
    { id: "normal", label: "Normal" },
    { id: "largo", label: "Largo" },
  ], "normal"),
  toggle("texto", "uppercaseTitles", "Títulos em maiúsculas", "Os títulos aparecem em LETRAS GRANDES.", false),

  // Animações
  toggle("movimento", "animations", "Mostrar animações", "Os movimentos ao tocar, trocar de aba e abrir janelas."),
  choice("movimento", "animationSpeed", "Velocidade das animações", "Movimentos mais lentos ou mais rápidos.", [
    { id: "lenta", label: "Lenta" },
    { id: "normal", label: "Normal" },
    { id: "rapida", label: "Rápida" },
  ], "normal"),
  choice("movimento", "pageTransition", "Ao trocar de tela", "O movimento da tela nova quando ela abre.", [
    { id: "nenhuma", label: "Sem movimento" },
    { id: "aparecer", label: "Aparecer" },
    { id: "deslizar", label: "Deslizar" },
  ], "aparecer"),

  // Barras e menus
  toggle("barras", "navLabels", "Nomes na barra de baixo", "Mostra o nome embaixo de cada ícone."),
  choice("barras", "navIndicator", "Destaque da aba aberta", "Como a aba em que você está é marcada.", [
    { id: "pilula", label: "Pílula" },
    { id: "linha", label: "Linha em cima" },
    { id: "nenhum", label: "Só a cor" },
  ], "pilula"),
  choice("barras", "navStyle", "Estilo da barra de baixo", "Presa na borda ou flutuando sobre a tela.", [
    { id: "fixa", label: "Presa na borda" },
    { id: "flutuante", label: "Flutuante" },
    { id: "galeria", label: "Estilo Galeria" },
    { id: "compacta", label: "Minimalista" },
  ], "fixa"),
  choice("barras", "navAnimation", "Animação da barra de baixo", "Escolha como o destaque se movimenta quando você troca de aba.", [
    { id: "deslizar", label: "Deslizar" },
    { id: "pulso", label: "Pulsar" },
    { id: "nenhuma", label: "Sem animação" },
  ], "deslizar"),
  choice("barras", "navSize", "Altura da barra de baixo", "Uma barra mais baixa ou mais alta.", [
    { id: "compacta", label: "Baixa" },
    { id: "normal", label: "Normal" },
    { id: "alta", label: "Alta" },
  ], "normal"),
  toggle("barras", "headerSearch", "Pesquisa no topo", "A barra “Pesquisar apps” no topo da tela."),
  toggle("barras", "headerLogo", "Logo no topo", "A logo da Sisdb Store no topo da tela."),
  toggle("barras", "headerAvatar", "Sua letra no topo", "O atalho para a tela “Você” no topo."),
  toggle("barras", "headerSticky", "Topo preso ao rolar", "O topo continua na tela quando você rola."),
  toggle("barras", "translucentBars", "Barras transparentes", "As barras deixam ver um pouco do que passa por trás."),

  // Tela inicial
  toggle("inicio", "showFeatured", "Cartão “Em destaque”", "O cartão grande com a foto do app mais baixado."),
  toggle("inicio", "showNewApps", "Fileira “Novos apps”", "Os apps publicados por último."),
  toggle("inicio", "showMostUsed", "Ranking “Mais usados”", "A lista numerada dos apps mais baixados."),
  toggle("inicio", "showSortChips", "Botões de ordem", "Aleatórios, Melhor avaliados e A-Z."),
  choice("inicio", "defaultSort", "Ordem das sugestões", "A ordem em que as sugestões aparecem ao abrir a loja.", [
    { id: "random", label: "Aleatórios" },
    { id: "rating", label: "Melhor avaliados" },
    { id: "az", label: "A-Z" },
  ], "random"),
  toggle("inicio", "showAppCount", "Quantidade de apps", "O número de apps ao lado de “Sugestões para você”."),
  toggle("inicio", "showSavedApps", "Mostrar apps salvos", "Exibe a seção com os aplicativos que você guardou para depois."),
  toggle("inicio", "showWelcome", "Mensagem de boas-vindas", "Mostra uma saudação com seu nome no começo da tela inicial."),
  toggle("inicio", "showDividers", "Linhas entre os apps", "Uma linha separando cada app da lista."),

  // Listas de apps
  toggle("listas", "showRatings", "Notas", "As estrelas e a nota de cada app."),
  toggle("listas", "showDownloads", "Downloads", "Quantas vezes cada app foi baixado."),
  toggle("listas", "showDeveloper", "Quem publicou", "O nome da conta que publicou o app."),
  toggle("listas", "showVersion", "Versão", "A versão de cada app na lista."),
  toggle("listas", "showRank", "Números do ranking", "A posição de cada app em “Mais usados”."),

  // Página do app
  toggle("pagina", "showStats", "Faixa de números", "Nota, downloads e versão logo abaixo do nome."),
  toggle("pagina", "showScreenshots", "Fotos do app", "As fotos que quem publicou enviou."),
  choice("pagina", "screenshotSize", "Tamanho das fotos", "Fotos menores ou maiores na página do app.", [
    { id: "pequenas", label: "Pequenas" },
    { id: "normais", label: "Normais" },
    { id: "grandes", label: "Grandes" },
  ], "normais"),
  toggle("pagina", "showRatingSummary", "Resumo das notas", "A nota grande com as barras de 5 a 1 estrela."),
  toggle("pagina", "showComments", "Comentários", "O que as outras pessoas escreveram."),
  toggle("pagina", "showVersionHistory", "Histórico de versões", "A lista das versões já publicadas."),
] as const;

type Declared = (typeof PREFERENCE_OPTIONS)[number];
export type HomeBlockType = "heading" | "text" | "apps" | "new" | "featured" | "button" | "spacer" | "saved" | "welcome";
export type HomeBlock = {
  id: string;
  type: HomeBlockType;
  title: string;
  content?: string;
  target?: "/pesquisa" | "/publicar" | "/configuracoes" | "/ajustes";
};
export type ThemeMode = "system" | "light" | "dark";

export type Preferences = {
  themeMode: ThemeMode;
  [Option in Declared as Option["id"]]: Option extends {
    kind: "choice";
    values: readonly { id: infer Value }[];
  }
    ? Value
    : boolean;
} & { homeLayout: HomeBlock[]; customHomeEnabled: boolean };
export type AccentId = Preferences["accent"];
export type TextSizeId = Preferences["textSize"];

const OPTION_LIST: readonly PreferenceOption[] = PREFERENCE_OPTIONS;

/** Name of the attribute on <html> that carries one preference, e.g. textSize -> data-text-size. */
export function preferenceAttribute(id: string): string {
  return `data-${id.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}

/** Value written to that attribute: the chosen id, or "on" / "off" for a switch. */
export function preferenceAttributeValue(value: string | boolean): string {
  return typeof value === "boolean" ? (value ? "on" : "off") : value;
}

/** Reads saved preferences, falling back to the default for anything missing or unknown. */
export function normalizePreferences(raw: unknown): Preferences {
  const saved: Record<string, unknown> =
    raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const result: Record<string, unknown> = {};
  for (const option of OPTION_LIST) {
    const value = saved[option.id];
    if (option.kind === "toggle") {
      result[option.id] = typeof value === "boolean" ? value : option.default;
    } else {
      result[option.id] =
        typeof value === "string" && option.values.some((item) => item.id === value)
          ? value
          : option.default;
    }
  }
  const rawLayout = saved["homeLayout"];
  result["homeLayout"] = Array.isArray(rawLayout)
    ? rawLayout.filter((block): block is HomeBlock =>
        Boolean(block && typeof block === "object" &&
          typeof (block as HomeBlock).id === "string" &&
          ["heading", "text", "apps", "new", "featured", "button", "spacer", "saved", "welcome"].includes((block as HomeBlock).type) &&
          typeof (block as HomeBlock).title === "string"),
      ).slice(0, 30)
    : [];
  result["customHomeEnabled"] = typeof saved["customHomeEnabled"] === "boolean" ? saved["customHomeEnabled"] : false;
  result["themeMode"] = saved["themeMode"] === "light" || saved["themeMode"] === "dark" || saved["themeMode"] === "system" ? saved["themeMode"] : "system";
  return result as unknown as Preferences;
}

/** The look of the store for someone who never opened Ajustes. */
export const DEFAULT_PREFERENCES: Preferences = normalizePreferences({});
