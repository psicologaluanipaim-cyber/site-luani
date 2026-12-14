import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const root = process.cwd();
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");

function extractArray(source, marker) {
  const markerIndex = source.indexOf(marker);
  if (markerIndex < 0) throw new Error("Não foi possível localizar os artigos adicionados em app.js.");
  const start = source.indexOf("[", markerIndex + marker.length);
  let depth = 0, inString = false, escaped = false;
  for (let i = start; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
    } else {
      if (ch === '"') inString = true;
      else if (ch === "[") depth++;
      else if (ch === "]") {
        depth--;
        if (depth === 0) return JSON.parse(source.slice(start, i + 1));
      }
    }
  }
  throw new Error("O bloco de artigos em app.js está incompleto.");
}

const encoded = app.match(/const BLOG_DATA_B64="([^"]+)";/);
if (!encoded) throw new Error("Não foi possível localizar BLOG_DATA_B64 em app.js.");
const baseArticles = JSON.parse(zlib.gunzipSync(Buffer.from(encoded[1], "base64")).toString("utf8"));
const extraArticles = extractArray(app, "blogArticles.push(...");
const articles = [...baseArticles, ...extraArticles];

const ctas = {
  "como-saber-se-preciso-de-psicoterapia": [["Saiba mais sobre a psicoterapia para adultos", "/psicoterapia-adultos/"]],
  "como-funciona-a-primeira-consulta-com-um-psicologo": [["Psicoterapia para adultos", "/psicoterapia-adultos/"], ["Psicoterapia para crianças e adolescentes", "/psicoterapia-criancas-adolescentes/"]],
  "como-saber-se-minha-ansiedade-precisa-de-acompanhamento-psicologico": [["Psicoterapia para adultos", "/psicoterapia-adultos/"]],
  "por-que-repetimos-comportamentos-que-gostariamos-de-mudar": [["Psicoterapia para adultos", "/psicoterapia-adultos/"]],
  "preciso-de-encaminhamento-medico-avaliacao-neuropsicologica": [["Avaliação neuropsicológica de adultos", "/avaliacao-adultos/"], ["Avaliação neuropsicológica de crianças e adolescentes", "/avaliacao-criancas-adolescentes/"]],
  "quanto-tempo-dura-avaliacao-neuropsicologica": [["Avaliação neuropsicológica de adultos", "/avaliacao-adultos/"], ["Avaliação neuropsicológica de crianças e adolescentes", "/avaliacao-criancas-adolescentes/"]],
  "como-sao-os-testes-de-uma-avaliacao-neuropsicologica": [["Avaliação neuropsicológica de adultos", "/avaliacao-adultos/"], ["Avaliação neuropsicológica de crianças e adolescentes", "/avaliacao-criancas-adolescentes/"]],
  "primeiros-sinais-autismo-bebes-criancas": [["Avaliação de bebês e crianças pequenas", "/avaliacao-bebes-criancas-pequenas/"]],
  "avaliacao-neuropsicologica-criancas-idade-escolar": [["Avaliação neuropsicológica de crianças e adolescentes", "/avaliacao-criancas-adolescentes/"]],
  "crianca-dificuldade-atencao-tdah-outras-causas": [["Avaliação neuropsicológica de crianças e adolescentes", "/avaliacao-criancas-adolescentes/"]],
  "tdah-em-adultos-sintomas-diagnostico": [["Avaliação neuropsicológica de adultos", "/avaliacao-adultos/"], ["Psicoterapia para pessoas com TDAH", "/acompanhamento-tdah/"]],
  "tdah-ou-ansiedade-como-diferenciar": [["Avaliação neuropsicológica de adultos", "/avaliacao-adultos/"], ["Psicoterapia para pessoas com TDAH", "/acompanhamento-tdah/"]],
  "masking-autismo-camuflagem-social": [["Avaliação neuropsicológica de adultos", "/avaliacao-adultos/"], ["Psicoterapia para pessoas autistas", "/acompanhamento-autismo/"]],
  "autismo-adultos-diagnostico-vida-adulta": [["Avaliação neuropsicológica de adultos", "/avaliacao-adultos/"], ["Psicoterapia para pessoas autistas", "/acompanhamento-autismo/"]],
  "dependencia-emocional-sinais-como-identificar": [["Psicoterapia para adultos", "/psicoterapia-adultos/"]],
  "como-aprender-dizer-nao-estabelecer-limites": [["Psicoterapia para adultos", "/psicoterapia-adultos/"]],
  "avaliacao-neuropsicologica-bebes-criancas-pequenas": [["Avaliação de bebês e crianças pequenas", "/avaliacao-bebes-criancas-pequenas/"]],
  "por-que-nunca-acho-que-esta-bom-o-suficiente": [["Psicoterapia para adultos", "/psicoterapia-adultos/"]],
  "por-que-nao-consigo-controlar-minhas-emocoes": [["Psicoterapia para adultos", "/psicoterapia-adultos/"]]
};

const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[ch]));

function renderBlocks(blocks = []) {
  return blocks.map((block, index) => {
    if (block.type === "h2") return "<h2>" + esc(block.text) + "</h2>";
    if (block.type === "ul" || block.type === "ol") {
      return "<" + block.type + ">" + (block.items || []).map(item => "<li>" + esc(item) + "</li>").join("") + "</" + block.type + ">";
    }
    let text = String(block.text ?? "");
    if (index === 0) text = text.replace(/^\\d+\\.\\s*/, "");
    return "<p>" + esc(text) + "</p>";
  }).join("\\n");
}

function shell(title, description, canonical, body, jsonLd = null) {
  const schema = jsonLd ? '<script type="application/ld+json">' + JSON.stringify(jsonLd).replace(/</g, "\\u003c") + "</script>" : "";
  return '<!doctype html>\\n<html lang="pt-BR">\\n<head>\\n<meta charset="utf-8">\\n<meta name="viewport" content="width=device-width,initial-scale=1">\\n<meta name="description" content="' + esc(description) + '">\\n<title>' + esc(title) + '</title>\\n<link rel="canonical" href="' + canonical + '">\\n<link rel="icon" type="image/svg+xml" href="/favicon.svg">\\n<link rel="stylesheet" href="/styles.css?v=57">\\n' + schema + '\\n<script defer src="/app.js?v=62"></script>\\n</head>\\n<body>' + body + '</body>\\n</html>\\n';
}

const header = '<header class="site-header"><nav class="nav" aria-label="Navegação principal"><a class="brand" href="/"><span class="monogram">LP</span><span class="brand-copy"><span class="brand-name">Luani dos Santos Paim</span><span class="brand-sub">Psicóloga e Neuropsicóloga · CRP 07/30072</span></span></a><a href="/#servicos">Serviços</a><a href="/sobre/">Sobre mim</a><a href="/conteudos/">Conteúdos</a><a class="nav-cta" href="/#escolher-atendimento">Escolher atendimento</a></nav></header>';
const footer = '<footer class="site-footer"><div class="footer-inner"><div><h3>Luani dos Santos Paim</h3><p>Psicóloga e Neuropsicóloga · CRP 07/30072<br>Mente Viva Psicologia e Neuropsicologia</p></div><div class="footer-contact"><p>Taquara/RS</p><a href="mailto:psicologaluanipaim@gmail.com">psicologaluanipaim@gmail.com</a><a href="tel:+5554981514108">(54) 98151-4108</a></div><div><h3>Informações</h3><a href="/agendamento/">Contato e agendamento</a><a href="/privacidade/">Política de privacidade</a></div></div></footer>';

for (const article of articles) {
  if (!article.slug || !article.title || !article.description || !Array.isArray(article.blocks)) {
    throw new Error("Artigo com dados incompletos: " + JSON.stringify({ slug: article.slug, title: article.title }));
  }
  const canonical = "https://psicologaluanipaim.com.br/conteudos/" + article.slug + "/";
  const related = (ctas[article.slug] || []).map(([label, url]) => '<a href="' + url + '">' + esc(label) + "</a>").join("");
  const cta = related ? '<section class="article-cta"><h2>Como posso ajudar?</h2><p>Veja os atendimentos relacionados a este assunto.</p><div class="article-cta-links">' + related + "</div></section>" : "";
  const body = header + '<main><article class="blog-article"><div class="eyebrow"><a href="/conteudos/">Conteúdos</a> / ' + esc(article.category) + "</div><h1>" + esc(article.title) + '</h1><p class="blog-byline">Luani Paim — Psicóloga e Neuropsicóloga</p><div class="prose blog-prose">' + renderBlocks(article.blocks) + "</div>" + cta + '<a class="blog-back" href="/conteudos/">Voltar para Conteúdos</a></article></main>' + footer;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "headline": article.title,
    "description": article.description,
    "inLanguage": "pt-BR",
    "mainEntityOfPage": canonical,
    "author": { "@type": "Person", "name": "Luani dos Santos Paim", "url": "https://psicologaluanipaim.com.br/sobre/" },
    "publisher": { "@type": "Organization", "name": "Mente Viva Psicologia e Neuropsicologia", "url": "https://psicologaluanipaim.com.br/" }
  };
  const dir = path.join(root, "conteudos", article.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), shell(article.title + " | Luani Paim", article.description, canonical, body, jsonLd), "utf8");
}

const categories = [...new Set(articles.map(article => article.category))];
const cards = categories.map(category => '<section class="blog-category"><h2>' + esc(category) + '</h2><div class="blog-grid">' + articles.filter(article => article.category === category).map(article => '<a class="blog-card" href="/conteudos/' + article.slug + '/"><span>' + esc(article.category) + "</span><h3>" + esc(article.title) + "</h3><p>" + esc(article.description) + '</p><b>Leia o artigo</b></a>').join("") + "</div></section>").join("");
const hubBody = header + '<main><section class="page-hero blog-hero"><div class="eyebrow">Conteúdos</div><h1>Conteúdos</h1><p class="lead">Conteúdos preparados pela psicóloga Luani Paim.</p></section><section class="blog-list">' + cards + "</section></main>" + footer;
fs.mkdirSync(path.join(root, "conteudos"), { recursive: true });
fs.writeFileSync(path.join(root, "conteudos", "index.html"), shell("Conteúdos | Luani Paim", "Artigos sobre psicoterapia, saúde mental e avaliação neuropsicológica, preparados pela psicóloga e neuropsicóloga Luani Paim.", "https://psicologaluanipaim.com.br/conteudos/", hubBody), "utf8");

console.log("Pré-renderização concluída: " + articles.length + " artigos e página de conteúdos.");
