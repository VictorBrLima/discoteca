// Gerado por `npm run gerar-funcao`: não edite aqui. O código está em
// scripts/funcao-catalogo/ e src/api/pacote.ts.
// @ts-nocheck
// supabase/functions/conferir-lancamentos/logica.ts
/** Compara o segredo sem dizer, pelo tempo, quanto dele acertou. */
function iguaisEmTempoConstante(a, b) {
	const x = new TextEncoder().encode(a);
	const y = new TextEncoder().encode(b);
	let diferenca = x.length ^ y.length;
	for (let i = 0; i < Math.max(x.length, y.length); i++) diferenca |= (x[i] ?? 0) ^ (y[i] ?? 0);
	return diferenca === 0;
}
// src/api/erros.ts
/** Em nome da Discoteca: quem lê não sabe das fontes (decisão 0070). */
function mensagem(tipo) {
	switch (tipo) {
		case "sem-rede": return "Sem internet. Mostrando o que já estava salvo.";
		case "fora": return "A Discoteca não conseguiu acessar estas informações. Tente de novo em alguns minutos.";
		case "limite": return "Muitos pedidos seguidos. Aguarde alguns segundos.";
	}
}
var ErroApi = class extends Error {
	tipo;
	fonte;
	/** Status HTTP da última tentativa; ausente quando a rede falhou. */
	status;
	constructor(tipo, fonte, status) {
		super(mensagem(tipo));
		this.name = "ErroApi";
		this.tipo = tipo;
		this.fonte = fonte;
		this.status = status;
	}
};
/** Erro de uma resposta HTTP que não deu certo. */
function erroDaResposta(fonte, status) {
	return new ErroApi(status === 429 ? "limite" : "fora", fonte, status);
}
/**
* Converte o que o `fetch` lançou. Cancelamento (`AbortError`) e erros já
* convertidos passam adiante como vieram: sair da tela não é falha de API.
*/
function erroDaFalha(fonte, causa) {
	if (causa instanceof ErroApi) return causa;
	if (causa instanceof DOMException && causa.name === "AbortError") return causa;
	if (causa instanceof TypeError) return new ErroApi("sem-rede", fonte);
	return causa;
}
// src/api/fila.ts
/** Quem sai primeiro; no empate, quem chegou antes. */
const ORDEM = [
	"alta",
	"baixa",
	"ociosa"
];
function descartada() {
	return new DOMException("Substituída por um pedido mais recente", "AbortError");
}
var Fila = class {
	intervaloMs;
	esperando = [];
	/** Momento a partir do qual o próximo pedido pode sair. */
	proximaVez = 0;
	relogio;
	constructor(intervaloMs) {
		this.intervaloMs = intervaloMs;
	}
	/** Resolve quando chega a vez do pedido; rejeita com `AbortError` se ele sair da fila. */
	vez({ prioridade = "alta", signal, grupo } = {}) {
		if (signal?.aborted) return Promise.reject(signal.reason);
		if (grupo !== void 0) for (const antigo of this.esperando.filter((p) => p.grupo === grupo)) {
			this.retirar(antigo);
			antigo.recusar(descartada());
		}
		return new Promise((resolver, rejeitar) => {
			const sair = () => {
				this.retirar(pedido);
				rejeitar(signal?.reason);
			};
			const pedido = {
				prioridade,
				grupo,
				liberar: () => {
					signal?.removeEventListener("abort", sair);
					resolver();
				},
				recusar: (motivo) => {
					signal?.removeEventListener("abort", sair);
					rejeitar(motivo);
				}
			};
			signal?.addEventListener("abort", sair, { once: true });
			this.esperando.push(pedido);
			this.agendar();
		});
	}
	retirar(pedido) {
		const i = this.esperando.indexOf(pedido);
		if (i >= 0) this.esperando.splice(i, 1);
	}
	agendar() {
		if (this.relogio !== void 0 || this.esperando.length === 0) return;
		const espera = Math.max(0, this.proximaVez - Date.now());
		this.relogio = setTimeout(() => {
			this.relogio = void 0;
			const prioridade = ORDEM.find((o) => this.esperando.some((p) => p.prioridade === o));
			const pedido = this.esperando.find((p) => p.prioridade === prioridade);
			if (pedido) {
				this.retirar(pedido);
				this.proximaVez = Date.now() + this.intervaloMs;
				pedido.liberar();
			}
			this.agendar();
		}, espera);
	}
};
// src/dominio/texto.ts
/** Acentos latinos depois da decomposição (NFD): agudo, til, cedilha… */
const ACENTOS = /[\u0300-\u036f]/g;
/**
* Letras próprias, que a decomposição não separa em letra + acento, trocadas
* pelo que se digita num teclado comum ("MØ" vira "mo", "Ænima" vira
* "aenima"). Já em minúsculas.
*/
const LETRAS_PROPRIAS = {
	ø: "o",
	æ: "ae",
	œ: "oe",
	ß: "ss",
	ł: "l",
	đ: "d",
	ð: "d",
	þ: "th",
	ı: "i"
};
const LETRA_PROPRIA = new RegExp(`[${Object.keys(LETRAS_PROPRIAS).join("")}]`, "g");
/** Apóstrofo reto, curvo e modificador, e ponto: somem sem separar palavras. */
const QUE_SOMEM = /['’ʼ.]/g;
/** Qualquer outra coisa que não seja letra, número ou sinal de outro alfabeto. */
const SEPARADORES = /[^\p{L}\p{N}\p{M}]+/gu;
const nomes = new Intl.Collator("pt-BR", { sensitivity: "base" });
/** Ordem alfabética, sem contar acentos nem maiúsculas. */
const compararNomes = (a, b) => nomes.compare(a, b);
/**
* Minúsculas, sem acentos e sem pontuação. Apóstrofo e ponto somem
* ("R.E.M." vira "rem"); a outra pontuação separa palavras ("AC/DC" vira
* "ac dc"). Letras como ø, æ e ß viram as simples ("o", "ae", "ss").
* Letras de outros alfabetos ficam como estão.
*/
function normalizar(texto) {
	return texto.normalize("NFD").replace(ACENTOS, "").normalize("NFC").toLowerCase().replace(LETRA_PROPRIA, (letra) => LETRAS_PROPRIAS[letra]).replace(QUE_SOMEM, "").replace(SEPARADORES, " ").trim();
}
// src/dominio/datas.ts
/** Completa a data parcial para o primeiro dia: "1997" vale 1997-01-01. */
function dataCompleta(data) {
	if (!data) return null;
	const [ano, mes = "01", dia = "01"] = data.split("-");
	return `${ano}-${mes}-${dia}`;
}
/** O ano da data, parcial ou completa; sem data, null. */
function anoDe(data) {
	return data ? Number(data.slice(0, 4)) : null;
}
/** Comparador para `sort` pela data completada, com as sem data no fim. */
function compararDatas(a, b) {
	const da = dataCompleta(a);
	const db = dataCompleta(b);
	if (da === db) return 0;
	if (da === null) return 1;
	if (db === null) return -1;
	return da < db ? -1 : 1;
}
/**
* Ordem de lançamento: data completada, depois título em ordem alfabética;
* sem data no fim. Devolve uma lista nova.
*/
function ordenarPorData(itens) {
	return [...itens].sort((a, b) => compararDatas(a.data, b.data) || compararNomes(a.titulo, b.titulo));
}
// src/dominio/inicio.ts
/** O de mais escutas; no empate ou sem escutas, o primeiro da lista. */
function maisOuvido(discos, escutas) {
	const de = (disco) => escutas.get(disco.id) ?? 0;
	return discos.reduce((melhor, disco) => melhor && de(melhor) >= de(disco) ? melhor : disco, void 0);
}
// src/dados/discosRecomendados.ts
/** Quantos discos de cada artista concorrem, do mais ao menos conhecido. */
const CONCORRENTES = 8;
/** Quanto se espera pelas escutas antes de ficar com o mais conhecido. */
const ESPERA_MS = 2e3;
/**
* O disco de cada artista, por MBID; quem não tem álbum fica de fora. Sem as
* escutas, por falha ou demora, vale o que tem artigo em mais Wikipedias.
*/
async function discosRecomendados(artistas, { wikidata, listenbrainz }, { signal, esperaMs = ESPERA_MS }) {
	const { dado } = await wikidata.discosDosArtistas(artistas, { signal });
	const porArtista = [...dado].map(([id, discos]) => [id, discos.slice(0, CONCORRENTES)]);
	const ids = porArtista.flatMap(([, discos]) => discos.map((d) => d.id));
	if (ids.length === 0) return /* @__PURE__ */ new Map();
	let relogio;
	const escutas = await Promise.race([listenbrainz.escutasDosAlbuns(ids).then((r) => r.dado, () => /* @__PURE__ */ new Map()), new Promise((pronto) => {
		relogio = setTimeout(() => pronto(/* @__PURE__ */ new Map()), esperaMs);
	})]);
	clearTimeout(relogio);
	return new Map(porArtista.flatMap(([id, discos]) => {
		const disco = maisOuvido(discos, escutas);
		return disco ? [[id, disco]] : [];
	}));
}
// src/dominio/tipos.ts
/** Tipos secundários na ordem de precedência; o primeiro presente vence. */
const SECUNDARIOS = [
	[["Live"], "ao-vivo"],
	[["Compilation"], "coletanea"],
	[["Soundtrack"], "trilha"],
	[["Remix", "DJ-mix"], "remix"],
	[["Demo"], "demo"]
];
const PRIMARIOS = {
	Album: "estudio",
	EP: "ep",
	Single: "single"
};
function tipoDeLancamento(grupo) {
	const secundarios = grupo["secondary-types"] ?? [];
	for (const [nomes, tipo] of SECUNDARIOS) if (nomes.some((nome) => secundarios.includes(nome))) return tipo;
	if (secundarios.length > 0) return "outros";
	return PRIMARIOS[grupo["primary-type"] ?? ""] ?? "outros";
}
// src/dominio/discografia.ts
/**
* Os discos em ordem de lançamento original; sem data no fim, empate pelo
* título. Um release group repetido (páginas que se sobrepõem) entra uma vez.
*/
function discosDaDiscografia(grupos) {
	const porId = /* @__PURE__ */ new Map();
	for (const grupo of grupos) {
		if (porId.has(grupo.id)) continue;
		const data = grupo["first-release-date"] || null;
		porId.set(grupo.id, {
			id: grupo.id,
			titulo: grupo.title,
			data,
			ano: anoDe(data),
			tipo: tipoDeLancamento(grupo),
			...grupo.disambiguation ? { desambiguacao: grupo.disambiguation } : {}
		});
	}
	return ordenarPorData([...porId.values()]);
}
// src/dominio/spotify.ts
const LINK = /^(?:https?:\/\/)?open\.spotify\.com\/(?:intl-[a-z]{2}\/)?album\/([A-Za-z0-9]{22})(?:[/?#].*)?$/;
const URI = /^spotify:album:([A-Za-z0-9]{22})$/;
/** Devolve `https://open.spotify.com/album/<id>`, ou null se não for álbum. */
function normalizarLinkSpotify(texto) {
	const limpo = (texto ?? "").trim();
	const id = LINK.exec(limpo)?.[1] ?? URI.exec(limpo)?.[1];
	return id ? `https://open.spotify.com/album/${id}` : null;
}
/** O primeiro link de álbum do Spotify da edição, sem os encerrados. */
function linkDaEdicao(edicao) {
	for (const relacao of edicao.relations ?? []) {
		if (relacao.ended) continue;
		const link = normalizarLinkSpotify(relacao.url?.resource);
		if (link) return link;
	}
	return null;
}
// src/dominio/edicoes.ts
const REMASTER = /re[-\u2010\u2011]?master/;
/** Só numa edição posterior: no lançamento, "mix" pode ser o próprio título. */
const NOVA_MIXAGEM = /\bmix\b/;
const EDICAO_ESPECIAL = /deluxe|expanded|special|collector|anniversary|edition|edição|oknotok|bonus/;
/**
* Quantas faixas a edição tem, em todos os discos. As camadas SACD de um SACD
* híbrido repetem a camada CD e não contam. Sem a informação, null.
*/
function contarFaixas(edicao) {
	return (edicao.media ?? []).filter((m) => !m.format?.startsWith("Hybrid SACD (SACD layer")).reduce((soma, m) => soma + m["track-count"], 0) || null;
}
/** Mais de um ano depois do álbum; sem uma das datas, não dá para dizer. */
function ePosterior(edicao, anoDoAlbum) {
	const ano = anoDe(edicao.date);
	return Boolean(ano && anoDoAlbum && ano > anoDoAlbum + 1);
}
function marcaNoTexto(edicao) {
	const texto = textoDa(edicao);
	if (REMASTER.test(texto)) return "Remaster";
	if (EDICAO_ESPECIAL.test(texto)) return "Edição especial";
	return null;
}
const textoDa = (edicao) => `${edicao.title} ${edicao.disambiguation ?? ""}`.toLowerCase();
/**
* Os números de faixas do disco como foi lançado: os das edições com data de
* até um ano depois do álbum e sem marca no texto. Pode haver mais de um: o
* Surfer Rosa saiu em 1988 com 13 faixas no vinil e 14 no CD.
*/
function faixasDoLancamento(edicoes, anoDoAlbum) {
	const doLancamento = edicoes.filter((e) => anoDe(e.date) && !ePosterior(e, anoDoAlbum) && !marcaNoTexto(e));
	return new Set(doLancamento.map(contarFaixas).filter((faixas) => faixas !== null));
}
/**
* Marca pelo título e pela desambiguação. Sem marca no texto, uma edição
* lançada mais de um ano depois do álbum é o mesmo disco se tiver o número de
* faixas do lançamento; com faixas a mais ou a menos, ou sem essa informação,
* é Reedição.
*/
function marcaDeReedicao(edicao, anoDoAlbum, faixas = /* @__PURE__ */ new Set()) {
	const noTexto = marcaNoTexto(edicao);
	if (noTexto || !ePosterior(edicao, anoDoAlbum)) return noTexto;
	if (NOVA_MIXAGEM.test(textoDa(edicao))) return "Edição especial";
	const quantas = contarFaixas(edicao);
	return quantas !== null && faixas.has(quantas) ? null : "Reedição";
}
/** O formato do primeiro disco, sem as variações ("12\" Vinyl", "SHM-CD"). */
function formatoDa(edicao) {
	const formato = edicao.media?.[0]?.format;
	if (!formato) return null;
	if (/vinyl/i.test(formato)) return "vinil";
	if (/cassette/i.test(formato)) return "cassete";
	if (/digital media/i.test(formato)) return "digital";
	if (/sacd/i.test(formato)) return "SACD";
	if (/(?<!V)CD/.test(formato)) return "CD";
	return formato;
}
const MAXIMO_NO_SELETOR = 30;
/**
* Junta as edições que seriam a mesma escolha (decisão 0024): o mesmo disco,
* por formato e número de faixas; as com marca, também por ano. Cada link do
* Spotify tem a sua opção, e as edições sem link ficam com a do primeiro.
*/
function juntarEquivalentes(emOrdem, representante) {
	const grupos = /* @__PURE__ */ new Map();
	for (const item of emOrdem) {
		const chave = [
			item.marca ?? "",
			item.marca ? anoDe(item.edicao.date) ?? "" : "",
			formatoDa(item.edicao) ?? "",
			contarFaixas(item.edicao) ?? ""
		].join("|");
		const grupo = grupos.get(chave);
		if (grupo) grupo.push(item);
		else grupos.set(chave, [item]);
	}
	return [...grupos.values()].flatMap((grupo) => {
		const [primeiro = null, ...outros] = new Set(grupo.flatMap((e) => e.link ?? []));
		return [primeiro, ...outros].map((link) => {
			const daOpcao = grupo.filter((e) => (e.link ?? primeiro) === link);
			return {
				...representante(daOpcao),
				link,
				equivalentes: daOpcao.map((e) => e.edicao.id)
			};
		});
	});
}
/**
* A edição original e as opções do seletor, a partir de todas as edições do
* álbum. Entram as Official (ou todas, se não houver nenhuma), em ordem de
* data; no empate, a que tem link do Spotify e depois a ordem do MusicBrainz.
* A original é a sem marca de reedição que tem a data do álbum; sem ela, a
* primeira sem marca, ou a primeira de todas.
*/
function edicoesDoAlbum(edicoes, dataDoAlbum, preferida, corrigida) {
	const oficiais = edicoes.filter((e) => e.status === "Official");
	const consideradas = oficiais.length > 0 ? oficiais : edicoes;
	const anoDoAlbum = anoDe(dataDoAlbum);
	const faixas = faixasDoLancamento(consideradas, anoDoAlbum);
	const emOrdem = consideradas.map((edicao) => ({
		edicao,
		marca: marcaDeReedicao(edicao, anoDoAlbum, faixas),
		link: linkDaEdicao(edicao)
	})).sort((a, b) => compararDatas(a.edicao.date, b.edicao.date) || Number(b.link !== null) - Number(a.link !== null));
	const semMarca = emOrdem.filter((e) => e.marca === null);
	const escolhida = corrigida && emOrdem.find((e) => e.edicao.id === corrigida) || (semMarca.find((e) => dataDoAlbum && e.edicao.date === dataDoAlbum) ?? semMarca[0] ?? emOrdem[0]);
	const opcoes = juntarEquivalentes(emOrdem, (grupo) => grupo.find((e) => e === escolhida) ?? grupo.find((e) => e.edicao.id === preferida) ?? grupo.find((e) => e.link !== null) ?? grupo[0]);
	const temEdicao = (opcao, id) => id != null && opcao.equivalentes.includes(id);
	const original = opcoes.find((o) => temEdicao(o, escolhida?.edicao.id)) ?? null;
	const peso = (opcao) => {
		if (opcao === original) return 0;
		if (temEdicao(opcao, preferida)) return 1;
		if (opcao.link) return 2;
		return opcao.marca === null ? 3 : 4;
	};
	const porData = (a, b) => compararDatas(a.edicao.date, b.edicao.date);
	const seletor = opcoes.sort((a, b) => peso(a) - peso(b) || porData(a, b)).filter((o, posicao) => posicao < MAXIMO_NO_SELETOR || peso(o) <= 2).sort((a, b) => Number(b === original) - Number(a === original) || porData(a, b));
	const comLink = emOrdem.filter((e) => e.link !== null);
	return {
		original,
		seletor,
		maisAntigaComLink: comLink.find((e) => e.marca === null) ?? comLink[0] ?? null,
		emOrdem
	};
}
/** A opção que a edição `id` ocupa no seletor; sem ela, a original. */
function edicaoExibida(album, id) {
	return album.seletor.find((o) => id != null && o.equivalentes.includes(id)) ?? album.original;
}
// src/api/conexao.ts
/**
* O aparelho se diz sem internet. Às vezes ele erra, com a conexão
* funcionando: serve para não insistir, nunca para deixar de tentar.
*/
const semInternet = () => typeof navigator !== "undefined" && navigator.onLine === false;
// src/api/tempo.ts
/**
* Espera `ms` milissegundos. Se o sinal for cancelado antes, rejeita com o
* motivo do cancelamento (um `AbortError`), para quem saiu da tela não ficar
* esperando à toa.
*/
function dormir(ms, signal) {
	return new Promise((resolver, rejeitar) => {
		if (signal?.aborted) {
			rejeitar(signal.reason);
			return;
		}
		const cancelar = () => {
			clearTimeout(id);
			rejeitar(signal?.reason);
		};
		const id = setTimeout(() => {
			signal?.removeEventListener("abort", cancelar);
			resolver();
		}, ms);
		signal?.addEventListener("abort", cancelar, { once: true });
	});
}
// src/api/tentativas.ts
const MAXIMO_DE_TENTATIVAS = 4;
function vaiTentarDeNovo(status) {
	return status === 429 || status >= 500;
}
/**
* Quanto esperar antes da próxima tentativa: o `Retry-After` (em segundos ou
* como data), quando vier e for legível; senão 1 s, 3 s e 6 s.
* No navegador, o `Retry-After` só é visível se a fonte o liberar no CORS
* (`Access-Control-Expose-Headers`); sem isso, vale a espera padrão.
*/
function espera(resposta, tentativa, esperaBaseMs) {
	const padrao = esperaBaseMs * tentativa * (tentativa + 1) / 2;
	const valor = resposta?.headers.get("Retry-After")?.trim();
	if (!valor) return padrao;
	if (/^\d+$/.test(valor)) return Number(valor) * 1e3;
	const data = Date.parse(valor);
	return Number.isNaN(data) ? padrao : Math.max(0, data - Date.now());
}
/**
* Chama `fazer` até dar certo, no máximo 4 vezes. Cada chamada a `fazer` é
* uma nova entrada na fila da fonte, por isso cada tentativa volta à fila.
* Lança `ErroApi` no fim, ou o `AbortError` se o sinal for cancelado.
*/
async function comTentativas(fonte, fazer, { signal, esperaBaseMs = 1e3 } = {}) {
	for (let tentativa = 1;; tentativa++) {
		const ultima = tentativa >= MAXIMO_DE_TENTATIVAS;
		let resposta;
		try {
			resposta = await fazer();
		} catch (causa) {
			const erro = erroDaFalha(fonte, causa);
			if (!(erro instanceof ErroApi) || ultima || semInternet()) throw erro;
		}
		if (resposta) {
			if (resposta.ok) return resposta;
			if (!vaiTentarDeNovo(resposta.status) || ultima) throw erroDaResposta(fonte, resposta.status);
		}
		await dormir(espera(resposta, tentativa, esperaBaseMs), signal);
	}
}
// src/api/cliente.ts
/** Identificador do app (decisão 0014). */
const IDENTIFICADOR = "Discoteca/0.1 (https://github.com/VictorBrLima/discoteca)";
// src/api/listenbrainz.ts
const BASE$1 = "https://api.listenbrainz.org/1/popularity";
const ESTATISTICAS = "https://api.listenbrainz.org/1/stats/sitewide";
const PARECIDOS = "https://labs.api.listenbrainz.org/similar-artists/json";
/** O algoritmo que a página de artista do ListenBrainz usa. */
const ALGORITMO = "session_based_days_7500_session_300_contribution_5_threshold_10_limit_100_filter_True_skip_30";
/**
* Quantos álbuns do ranking da semana são lidos: a tela mostra 12, um por
* artista ou grupo, e um lançamento forte ocupa dezenas de posições.
*/
const EM_ALTA = 100;
/** Quantas faixas o bloco mostra. */
const QUANTAS_FAIXAS = 5;
/** Os mais ouvidos da semana com id no MusicBrainz, sem repetir. */
function primeirosComId(itens) {
	const vistos = /* @__PURE__ */ new Set();
	return itens.filter((i) => i.id && !vistos.has(i.id) && vistos.add(i.id));
}
/** As primeiras; a mesma música em duas gravações conta uma vez. */
function resumirFaixas(resposta) {
	const porTitulo = /* @__PURE__ */ new Map();
	for (const g of resposta) {
		if (porTitulo.size === QUANTAS_FAIXAS) break;
		const chave = normalizar(g.recording_name);
		if (porTitulo.has(chave)) continue;
		porTitulo.set(chave, {
			id: g.recording_mbid,
			titulo: g.recording_name,
			disco: g.release_name ?? null
		});
	}
	return [...porTitulo.values()];
}
function criarListenBrainz(cliente) {
	return {
		faixasMaisOuvidas(artista, opcoes = {}) {
			return cliente.obter({
				...opcoes,
				fonte: "ListenBrainz",
				tipo: "listenbrainz",
				url: `${BASE$1}/top-recordings-for-artist/${artista}`,
				resumir: resumirFaixas
			});
		},
		/**
		* As escutas de cada gravação, num pedido só, para a ordem da aba Músicas
		* (decisão 0031). Quem não tem escuta fica de fora.
		*/
		async escutasDasGravacoes(gravacoes, opcoes = {}) {
			const r = await cliente.obter({
				...opcoes,
				fonte: "ListenBrainz",
				tipo: "listenbrainz",
				grupo: "busca",
				url: `${BASE$1}/recording`,
				corpo: { recording_mbids: gravacoes },
				resumir: (resposta) => resposta.flatMap((g) => g.total_listen_count ? [[g.recording_mbid, g.total_listen_count]] : [])
			});
			return {
				...r,
				dado: new Map(r.dado)
			};
		},
		/**
		* Os álbuns mais ouvidos da semana no ListenBrainz (F1-16).
		* Antes de a estatística da semana sair, a resposta vem sem a lista.
		*/
		async emAltaNaSemana(opcoes = {}) {
			const albuns = await cliente.obter({
				...opcoes,
				fonte: "ListenBrainz",
				tipo: "novidades",
				url: `${ESTATISTICAS}/release-groups?range=week&count=${EM_ALTA}`,
				resumir: (resposta) => primeirosComId((resposta.payload?.release_groups ?? []).map((a) => ({
					id: a.release_group_mbid,
					titulo: a.release_group_name,
					artista: a.artist_name,
					...a.artist_mbids?.[0] && { artistaId: a.artist_mbids[0] }
				})))
			});
			return {
				...albuns,
				dado: { albuns: albuns.dado }
			};
		},
		/** Os artistas parecidos, do mais ao menos parecido (ListenBrainz Labs). */
		artistasParecidos(artista, opcoes = {}) {
			return cliente.obter({
				...opcoes,
				fonte: "ListenBrainz",
				tipo: "listenbrainz",
				pacote: {
					tipo: "artista",
					id: artista
				},
				url: `${PARECIDOS}?artist_mbids=${artista}&algorithm=${ALGORITMO}`,
				resumir: (resposta) => resposta.slice(0, 20).map((a) => ({
					id: a.artist_mbid,
					nome: a.name
				}))
			});
		},
		/**
		* As escutas de cada álbum, num pedido só. O endereço que dava os álbuns
		* mais ouvidos de um artista passou a exigir chave (decisão 0076).
		*/
		async escutasDosAlbuns(albuns, opcoes = {}) {
			const r = await cliente.obter({
				...opcoes,
				fonte: "ListenBrainz",
				tipo: "listenbrainz",
				url: `${BASE$1}/release-group`,
				corpo: { release_group_mbids: albuns },
				resumir: (resposta) => resposta.flatMap((a) => a.total_listen_count ? [[a.release_group_mbid, a.total_listen_count]] : [])
			});
			return {
				...r,
				dado: new Map(r.dado)
			};
		}
	};
}
// src/dominio/datasCorrigidas.ts
/** Pelo id do release group, a data da edição original. */
const DATAS_CORRIGIDAS = { "b8048f24-c026-3398-b23a-b5e50716cbc7": "1995-03-13" };
/** O mesmo álbum, com a data certa; o próprio, se não há correção. */
function comDataCerta(grupo) {
	const data = DATAS_CORRIGIDAS[grupo.id];
	return data ? {
		...grupo,
		"first-release-date": data
	} : grupo;
}
// src/dominio/musicas.ts
const REGRAVACAO = /\b(taylor[’']s version|re-?record(ed|ing)|regrava(da|do|ção))\b/i;
/** O que a história 12 esconde, e as outras versões que não são a original. */
const OUTRA_VERSAO = /\b(live|ao vivo|en vivo|en directo|remix(ed)?|rmx|demo|instrumental|karaoke|acoustic|acústic[ao]|sessions?|rehearsal|outtake|take \d+|alternat(e|ive)|early version|a ?cappella|commentary|stripped|cover|tribute|sped up|slowed|music video|(?<!original |album |stereo |mono |single |\d )mix)\b/i;
/** Marcas que não mudam a música: remasterização, versão do álbum, feat. */
const MESMA_MUSICA = /\b(remaster(ed|izad[oa])?|(album|single|original|lp|mono|stereo|explicit|clean|radio) (version|edit|mix)|\d{4} (mix|version)|edit|(\w+ )?editions?|deluxe|bonus track|mono|stereo|explicit|clean|feat\.?|ft\.|featuring)(\b|\s|$)/i;
/** O fim entre parênteses, entre colchetes ou depois de " - ". */
const SUFIXO = /\s*(?:\(([^()]*)\)|\[([^[\]]*)\]|\s[-–—]\s+([^-–—]+))\s*$/;
/** O título e os complementos do fim: "Creep (live) [demo]". */
function separar(titulo) {
	let base = titulo.trim();
	const sufixos = [];
	for (;;) {
		const achado = SUFIXO.exec(base);
		if (!achado || achado.index === 0) return {
			base,
			sufixos
		};
		const sufixo = achado[1] ?? achado[2] ?? achado[3];
		if (![
			REGRAVACAO,
			OUTRA_VERSAO,
			MESMA_MUSICA
		].some((marca) => marca.test(sufixo))) return {
			base,
			sufixos
		};
		sufixos.push(sufixo);
		base = base.slice(0, achado.index);
	}
}
function versaoDaGravacao(titulo, desambiguacao = "") {
	const nota = desambiguacao.replace(/\bfrom (the )?(film|movie|album)\b.*/i, "");
	const marcas = [...separar(titulo).sufixos, nota].join(" ; ");
	if (OUTRA_VERSAO.test(marcas)) return "escondida";
	return REGRAVACAO.test(marcas) ? "regravacao" : "original";
}
/**
* O que faz duas gravações serem a mesma música: o artista e o título sem as
* marcas de versão. A regravação do próprio artista é outra linha.
*/
function chaveDaMusica(musica) {
	const { base: titulo, sufixos } = separar(musica.nome);
	const regravacao = musica.regravacao ?? REGRAVACAO.test(sufixos.join(" ; "));
	return [
		musica.artistaMbid,
		normalizar(titulo) || titulo.toLowerCase(),
		...regravacao ? ["regravacao"] : []
	].join("|");
}
/** Nestes a gravação não é a original, e o álbum não serve de origem. */
const SEM_ORIGINAL = [
	"ao-vivo",
	"remix",
	"demo"
];
/** Artista especial dos discos de vários artistas: tributos e coletâneas. */
const VARIOS_ARTISTAS = "89ad4ac3-39f7-470e-963a-56509c546377";
const ehDeVariosArtistas = (edicao) => edicao["artist-credit"]?.some((c) => c.artist?.id === VARIOS_ARTISTAS) ?? false;
/**
* Estúdio antes; depois a mais antiga. Uma data incompleta ("1997") vale o fim
* do período: o lançamento com o dia conhecido passa na frente, como na
* escolha da edição original (edicoes.ts). Sem data vai para o fim.
*/
const compararOrigens = (a, b) => {
	const data = (o) => `${o.edicao.date || "9999"}~`;
	return Number(b.estudio) - Number(a.estudio) || (data(a) < data(b) ? -1 : +(data(a) > data(b)));
};
/**
* O álbum de origem (fase-1.md, Termos): o álbum de estúdio mais antigo com a
* gravação; sem ele, o lançamento mais antigo. null quando ela só saiu em
* discos ao vivo, de remixes ou demos, ou só em edições não oficiais.
*/
function origemDaGravacao(edicoes) {
	return edicoes.flatMap((edicao) => {
		const grupo = edicao["release-group"];
		if (!grupo || edicao.status && edicao.status !== "Official") return [];
		const tipo = tipoDeLancamento(grupo);
		if (SEM_ORIGINAL.includes(tipo)) return [];
		return [{
			edicao,
			estudio: tipo === "estudio" && !ehDeVariosArtistas(edicao)
		}];
	}).sort(compararOrigens)[0] ?? null;
}
/**
* As gravações reunidas em músicas, na ordem em que a primeira de cada uma
* aparece. A gravação que fica é a do álbum de origem.
*/
function agruparMusicas(gravacoes) {
	const grupos = /* @__PURE__ */ new Map();
	for (const gravacao of gravacoes) {
		const versao = versaoDaGravacao(gravacao.title, gravacao.disambiguation);
		if (gravacao.video || versao === "escondida") continue;
		const origem = origemDaGravacao(gravacao.releases ?? []);
		const credito = gravacao["artist-credit"] ?? [];
		if (!origem || credito.length === 0) continue;
		const { base } = separar(gravacao.title);
		const nome = versao === "regravacao" ? gravacao.title : base;
		const grupo = origem.edicao["release-group"];
		const musica = {
			mbid: gravacao.id,
			nome,
			nomeSemAcentos: normalizar(nome),
			artista: credito.map((c) => c.name + (c.joinphrase ?? "")).join(""),
			artistaMbid: credito[0].artist.id,
			album: grupo.title ?? origem.edicao.title,
			albumMbid: grupo.id,
			edicaoMbid: origem.edicao.id,
			...versao === "regravacao" && { regravacao: true },
			gravacoes: [gravacao.id]
		};
		const chave = chaveDaMusica(musica);
		const atual = grupos.get(chave);
		if (!atual) {
			grupos.set(chave, {
				musica,
				origem
			});
			continue;
		}
		const ids = [...atual.musica.gravacoes, gravacao.id];
		if (compararOrigens(origem, atual.origem) < 0) {
			atual.musica = musica;
			atual.origem = origem;
		}
		atual.musica.gravacoes = ids;
	}
	return [...grupos.values()].map((g) => g.musica);
}
// src/api/musicbrainz.ts
const BASE = "https://musicbrainz.org/ws/2";
/** Um ISRC válido: país, dono, ano e número (ISO 3901). */
const ISRC = /^[A-Z]{2}[A-Z0-9]{3}\d{7}$/;
/** Só o que `gravacoesDoIsrc` guarda: a resposta inteira passa de 100 KB. */
function resumirGravacoesDoIsrc(resposta, isrc) {
	return (resposta.recordings ?? []).filter((g) => g.isrcs?.includes(isrc)).map((g) => ({
		id: g.id,
		title: g.title,
		...g.disambiguation && { disambiguation: g.disambiguation },
		...g.video && { video: g.video },
		"artist-credit": g["artist-credit"],
		isrcs: [isrc],
		releases: (g.releases ?? []).map((r) => ({
			id: r.id,
			title: r.title,
			...r.date && { date: r.date },
			status: r.status ?? null,
			"artist-credit": r["artist-credit"]?.map((c) => ({
				name: c.name,
				...c.joinphrase && { joinphrase: c.joinphrase },
				...c.artist && { artist: { id: c.artist.id } }
			})),
			...r["release-group"] && { "release-group": {
				id: r["release-group"].id,
				title: r["release-group"].title,
				"primary-type": r["release-group"]["primary-type"] ?? null,
				"secondary-types": r["release-group"]["secondary-types"] ?? []
			} },
			media: (r.media ?? []).map((m) => ({
				position: m.position,
				"track-offset": m["track-offset"] ?? 0,
				track: (m.track ?? []).slice(0, 1).map((t) => ({ title: t.title }))
			}))
		}))
	}));
}
/** Resultados por busca (fase-1.md, Busca, "Camada MusicBrainz"). */
const LIMITE_DA_BUSCA = 25;
/**
* Gravações por busca: o máximo da API. A original de uma música famosa vem
* no meio de dezenas de covers com o mesmo título e a mesma nota.
*/
const LIMITE_DE_GRAVACOES = 100;
/** O máximo da busca do MusicBrainz: os lançamentos filtram depois (F1-16). */
const LIMITE_DOS_LANCAMENTOS = 100;
/** Quantas páginas de edições os lançamentos de um país juntam. */
const PAGINAS_DO_PAIS = 3;
/** Sem isto, as gravações piratas ao vivo tomam todas as vagas. */
const SO_OFICIAIS = "+status:official -comment:live";
/**
* Só somam na nota: o que saiu em single e em vários países é, quase sempre,
* a gravação original e não um cover (medido na decisão 0031).
*/
const SINAIS_DE_FAMA = ["primarytype:single", ...[
	"US",
	"GB",
	"DE",
	"JP",
	"FR",
	"AU",
	"BR"
].map((p) => `country:${p}`)].join(" ");
/** Além disto, o texto não é "música e artista". */
const TERMOS_COM_ARTISTA = 8;
/**
* A busca de músicas: o texto no título, ou uma parte no título e o resto no
* artista ("creep tlc", "hurt johnny cash").
*/
function consultaDeMusicas(texto) {
	const termos = termoDaBusca(texto).split(/\s+/);
	const ultima = termos.at(-1);
	const partes = [`recording:(${[...termos.slice(0, -1).map((termo) => `+${termo}`), `+(${ultima} OR ${ultima}*)`].join(" ")})`];
	if (termos.length <= TERMOS_COM_ARTISTA) for (let i = 1; i < termos.length; i++) partes.push(`(recording:"${termos.slice(0, i).join(" ")}" AND artist:"${termos.slice(i).join(" ")}")`);
	return `+(${partes.join(" OR ")}) ${SO_OFICIAIS} ${SINAIS_DE_FAMA}`;
}
/** Caracteres da sintaxe Lucene da busca do MusicBrainz. */
const SINTAXE_DA_BUSCA = /[+\-&|!(){}[\]^"~*?:\\/]/g;
/**
* O texto digitado como termo da busca: em minúsculas, para "AND" e "OR" não
* virarem operadores, e com a sintaxe escapada, para "AC/DC" não dar erro.
*/
function termoDaBusca(texto) {
	return texto.trim().toLowerCase().replace(SINTAXE_DA_BUSCA, (caractere) => `\\${caractere}`);
}
/** Sem as edições e as etiquetas, que pesam mais do que o resto. */
const resumirGrupo = (grupo) => ({
	id: grupo.id,
	title: grupo.title,
	score: grupo.score,
	"primary-type": grupo["primary-type"],
	"secondary-types": grupo["secondary-types"],
	"first-release-date": grupo["first-release-date"],
	"artist-credit": grupo["artist-credit"]?.map(({ name, joinphrase, artist }) => ({
		name,
		joinphrase,
		artist: {
			id: artist.id,
			name: artist.name
		}
	}))
});
/** O título e o artista como frases; o artista em qualquer das escritas. */
function consultaDoDisco({ titulo, artistas, anos }) {
	const nomes = artistas.map((nome) => `artist:"${termoDaBusca(nome)}"`);
	const periodo = anos ? ` AND firstreleasedate:[${anos[0]} TO ${anos[1]}-12-31]` : "";
	return `(releasegroup:"${termoDaBusca(titulo)}" AND (${nomes.join(" OR ")})${periodo})`;
}
function endereco(caminho, parametros) {
	const url = new URL(`${BASE}/${caminho}`);
	for (const [nome, valor] of Object.entries(parametros)) url.searchParams.set(nome, valor);
	url.searchParams.set("fmt", "json");
	return url.toString();
}
function criarMusicBrainz(cliente) {
	return {
		/**
		* Todas as edições de um álbum (release group), com links e tipo, numa
		* consulta paginada (decisão 0006) em vez de uma por edição. Se alguma
		* página veio vencida do cache, o resultado inteiro avisa.
		*/
		async edicoes(releaseGroup, opcoes = {}) {
			const todas = [];
			let vencido = false;
			let erro;
			for (let offset = 0;;) {
				const pagina = await cliente.obter({
					...opcoes,
					fonte: "MusicBrainz",
					tipo: "edicoes",
					pacote: {
						tipo: "album",
						id: releaseGroup
					},
					url: endereco("release", {
						"release-group": releaseGroup,
						inc: "url-rels release-groups media",
						limit: "100",
						offset: String(offset)
					})
				});
				todas.push(...pagina.dado.releases.map((e) => {
					const grupo = e["release-group"];
					return grupo ? {
						...e,
						"release-group": comDataCerta(grupo)
					} : e;
				}));
				vencido ||= pagina.vencido;
				erro ??= pagina.erro;
				offset += pagina.dado.releases.length;
				if (pagina.dado.releases.length === 0 || offset >= pagina.dado["release-count"]) break;
			}
			return erro ? {
				dado: todas,
				vencido,
				erro
			} : {
				dado: todas,
				vencido
			};
		},
		/**
		* Artistas pelo texto digitado, na ordem de relevância do MusicBrainz.
		* Uma busca nova tira da fila a que ainda esperava; as de outro tipo
		* ficam, porque a página de resultados pede as três (decisão 0102).
		*/
		async buscarArtistas(texto, opcoes = {}) {
			const r = await cliente.obter({
				...opcoes,
				fonte: "MusicBrainz",
				tipo: "busca",
				grupo: "busca-artistas",
				url: endereco("artist", {
					query: termoDaBusca(texto),
					limit: String(LIMITE_DA_BUSCA)
				})
			});
			return {
				...r,
				dado: r.dado.artists ?? []
			};
		},
		/**
		* Álbuns pelo texto digitado, só os de tipo primário Album, na ordem de
		* relevância. Ao vivo, coletâneas e remixes também são Album: o filtro de
		* discos originais (tipoDeLancamento) fica com quem monta os resultados.
		*/
		async buscarAlbuns(texto, opcoes = {}) {
			const r = await cliente.obter({
				...opcoes,
				fonte: "MusicBrainz",
				tipo: "busca",
				grupo: "busca-albuns",
				url: endereco("release-group", {
					query: `(${termoDaBusca(texto)}) AND primarytype:album`,
					limit: String(LIMITE_DA_BUSCA)
				})
			});
			return {
				...r,
				dado: (r.dado["release-groups"] ?? []).map(comDataCerta)
			};
		},
		/**
		* Lançamentos de qualquer tipo pelo título e pelo artista, vários discos
		* num pedido só (decisão 0066). `completo` é false quando há mais do que
		* veio: um disco que faltou se procura sozinho.
		*/
		async albunsPorNome(discos, opcoes = {}) {
			const r = await cliente.obter({
				...opcoes,
				fonte: "MusicBrainz",
				tipo: "busca",
				url: endereco("release-group", {
					query: discos.map(consultaDoDisco).join(" OR "),
					limit: "100"
				}),
				resumir: (resposta) => {
					const { count, "release-groups": grupos = [] } = resposta;
					return {
						count,
						"release-groups": grupos.map(resumirGrupo)
					};
				}
			});
			const grupos = (r.dado["release-groups"] ?? []).map(comDataCerta);
			return {
				grupos,
				completo: (r.dado.count ?? 0) <= grupos.length
			};
		},
		/**
		* Os álbuns que os artistas lançaram entre `desde` e `ate` (AAAA-MM-DD),
		* o mais novo primeiro, sem ao vivo, coletâneas e remixes (F1-16).
		*/
		async lancamentosDosArtistas(artistas, desde, ate, opcoes = {}) {
			return cliente.obter({
				...opcoes,
				fonte: "MusicBrainz",
				tipo: "novidades",
				url: endereco("release-group", {
					query: `arid:(${artistas.join(" OR ")}) AND primarytype:album AND firstreleasedate:[${desde} TO ${ate}]`,
					limit: String(LIMITE_DOS_LANCAMENTOS)
				}),
				resumir: (resposta) => (resposta["release-groups"] ?? []).filter((a) => !a["secondary-types"]?.length).sort((a, b) => (b["first-release-date"] ?? "").localeCompare(a["first-release-date"] ?? ""))
			});
		},
		/**
		* Os álbuns com edição no país entre `desde` e `ate` (Fase 6), um por
		* release group, sem ao vivo, coletâneas e remixes, na ordem das datas:
		* o mais novo primeiro, ou o mais próximo primeiro no Por vir.
		*/
		async lancamentosNoPais(pais, desde, ate, opcoes = {}) {
			const { porVir = false, ...resto } = opcoes;
			const paginas = [];
			for (let offset = 0; paginas.length < PAGINAS_DO_PAIS && (paginas.length === 0 || offset < paginas[0].dado.total); offset += LIMITE_DOS_LANCAMENTOS) paginas.push(await cliente.obter({
				...resto,
				fonte: "MusicBrainz",
				tipo: "novidades",
				url: endereco("release", {
					query: `country:${pais} AND date:[${desde} TO ${ate}] AND primarytype:album AND status:official`,
					limit: String(LIMITE_DOS_LANCAMENTOS),
					offset: String(offset)
				}),
				resumir: (resposta) => {
					const pagina = resposta;
					return {
						total: pagina.count ?? 0,
						albuns: (pagina.releases ?? []).flatMap((r) => {
							const g = r["release-group"];
							return !g || g["secondary-types"]?.length ? [] : [{
								id: g.id,
								title: g.title,
								score: r.score,
								"primary-type": g["primary-type"],
								"first-release-date": r.date,
								"artist-credit": r["artist-credit"]
							}];
						})
					};
				}
			}));
			const vistos = /* @__PURE__ */ new Set();
			return {
				dado: paginas.flatMap((p) => p.dado.albuns).filter((a) => !vistos.has(a.id) && vistos.add(a.id)).sort((a, b) => {
					const ordem = (a["first-release-date"] ?? "").localeCompare(b["first-release-date"] ?? "");
					return porVir ? ordem : -ordem;
				}),
				vencido: paginas.some((p) => p.vencido),
				erro: paginas.find((p) => p.erro)?.erro
			};
		},
		/**
		* Músicas pelo texto digitado, já reunidas (decisão 0031): a resposta tem
		* uns 400 KB, e só as músicas vão para o cache.
		*/
		buscarMusicas(texto, opcoes = {}) {
			return cliente.obter({
				...opcoes,
				fonte: "MusicBrainz",
				tipo: "busca",
				grupo: "busca-musicas",
				url: endereco("recording", {
					query: consultaDeMusicas(texto),
					limit: String(LIMITE_DE_GRAVACOES)
				}),
				resumir: (resposta) => agruparMusicas(resposta.recordings ?? [])
			});
		},
		/**
		* O artista pelo MBID, com os links (Wikidata, site, streaming), as
		* relações com outros artistas (integrantes, grupos), gêneros e tags.
		*/
		artista(mbid, opcoes = {}) {
			return cliente.obter({
				...opcoes,
				fonte: "MusicBrainz",
				tipo: "artista",
				pacote: {
					tipo: "artista",
					id: mbid
				},
				url: endereco(`artist/${mbid}`, { inc: "url-rels artist-rels genres tags" })
			});
		},
		/**
		* Os álbuns (release groups) do artista, de 100 em 100, até
		* LIMITE_DA_DISCOGRAFIA. Como no site do MusicBrainz, ficam de fora os que
		* só têm edição pirata, promocional ou pseudo (decisão 0023). A ordem de
		* lançamento fica com o domínio.
		*/
		async discografia(mbid, opcoes = {}) {
			const grupos = [];
			let total = 0;
			let vencido = false;
			let erro;
			while (grupos.length < 600) {
				const pagina = await cliente.obter({
					...opcoes,
					fonte: "MusicBrainz",
					tipo: "discografia",
					pacote: {
						tipo: "artista",
						id: mbid
					},
					url: endereco("release-group", {
						artist: mbid,
						"release-group-status": "website-default",
						limit: "100",
						offset: String(grupos.length)
					})
				});
				const lidos = pagina.dado["release-groups"];
				grupos.push(...lidos.map(comDataCerta));
				total = pagina.dado["release-group-count"];
				vencido ||= pagina.vencido;
				erro ??= pagina.erro;
				if (lidos.length === 0 || grupos.length >= total) break;
			}
			const dado = {
				grupos: grupos.slice(0, 600),
				total
			};
			return erro ? {
				dado,
				vencido,
				erro
			} : {
				dado,
				vencido
			};
		},
		/** O álbum (release group) pelo MBID: crédito, gêneros, tags e links. */
		async album(id, opcoes = {}) {
			const r = await cliente.obter({
				...opcoes,
				fonte: "MusicBrainz",
				tipo: "edicoes",
				pacote: {
					tipo: "album",
					id
				},
				url: endereco(`release-group/${id}`, { inc: "artist-credits genres tags url-rels" })
			});
			return {
				...r,
				dado: comDataCerta(r.dado)
			};
		},
		/**
		* A nota do público (0 a 5) e quantos votaram; null sem votos. É um pedido
		* à parte do álbum, feito só com a crítica liberada (decisão 0027).
		*/
		async notaDoPublico(id, opcoes = {}) {
			const r = await cliente.obter({
				...opcoes,
				fonte: "MusicBrainz",
				tipo: "edicoes",
				url: endereco(`release-group/${id}`, { inc: "ratings" })
			});
			const { value, "votes-count": votos } = r.dado.rating ?? {};
			return {
				...r,
				dado: typeof value === "number" && votos ? {
					nota: value,
					votos
				} : null
			};
		},
		/**
		* Todos os álbuns em que o artista aparece no crédito, em qualquer
		* posição, com o crédito completo (Fase 4, Participações). Lê até
		* LIMITE_DA_DISCOGRAFIA, em páginas de 100, como a discografia.
		*/
		async participacoes(mbid, opcoes = {}) {
			const grupos = [];
			let vencido = false;
			let erro;
			while (grupos.length < 600) {
				const pagina = await cliente.obter({
					...opcoes,
					fonte: "MusicBrainz",
					tipo: "discografia",
					url: endereco("release-group", {
						artist: mbid,
						inc: "artist-credits",
						limit: "100",
						offset: String(grupos.length)
					})
				});
				const lidos = pagina.dado["release-groups"] ?? [];
				grupos.push(...lidos.map(comDataCerta));
				vencido ||= pagina.vencido;
				erro ??= pagina.erro;
				if (lidos.length === 0 || grupos.length >= pagina.dado["release-group-count"]) break;
			}
			const dado = grupos.slice(0, 600);
			return erro ? {
				dado,
				vencido,
				erro
			} : {
				dado,
				vencido
			};
		},
		/**
		* As faixas de uma edição, com os selos e os créditos dela; só da edição
		* exibida, nunca de todas.
		*/
		faixas(edicao, opcoes = {}) {
			return cliente.obter({
				...opcoes,
				fonte: "MusicBrainz",
				tipo: "faixas",
				url: endereco(`release/${edicao}`, { inc: "recordings labels artist-rels" })
			});
		},
		/**
		* Os ISRC da gravação (Fase 10): o último recurso para achar a faixa no
		* Spotify quando o disco não tem link.
		*/
		async isrcs(gravacao, opcoes = {}) {
			return cliente.obter({
				...opcoes,
				fonte: "MusicBrainz",
				tipo: "faixas",
				url: endereco(`recording/${gravacao}`, { inc: "isrcs" }),
				resumir: (resposta) => (resposta.isrcs ?? []).filter((i) => typeof i === "string" && ISRC.test(i))
			});
		},
		/**
		* As gravações com este ISRC, com as edições em que saíram e a posição
		* da faixa em cada uma (Fase 10, Trazer as Curtidas). A busca, e não o
		* `isrc/<código>`, porque só ela traz o disco de cada edição.
		*/
		async gravacoesDoIsrc(isrc, opcoes = {}) {
			if (!ISRC.test(isrc)) return {
				dado: [],
				vencido: false
			};
			return cliente.obter({
				...opcoes,
				fonte: "MusicBrainz",
				tipo: "faixas",
				url: endereco("recording", {
					query: `isrc:${isrc}`,
					limit: "25"
				}),
				resumir: (resposta) => resumirGravacoesDoIsrc(resposta, isrc)
			});
		}
	};
}
// src/dominio/critica.ts
/** O endereço, se for da web: ele vira link na tela. */
function enderecoWeb(texto) {
	try {
		const url = new URL(texto ?? "");
		return /^https?:$/.test(url.protocol) ? url.href : null;
	} catch {
		return null;
	}
}
// src/api/wikidata.ts
/** O começo da URL que o Wikidata dá a cada imagem do Commons. */
const CAMINHO_DO_COMMONS = "/wiki/Special:FilePath/";
/** A consulta SPARQL: a foto (P18) de cada artista pelo MBID (P434). */
function urlDasFotos(mbids) {
	const consulta = `SELECT ?mbid (SAMPLE(?imagem) AS ?foto) WHERE { VALUES ?mbid { ${mbids.map((id) => JSON.stringify(id)).join(" ")} } ?item wdt:P434 ?mbid ; wdt:P18 ?imagem . } GROUP BY ?mbid`;
	const url = new URL("https://query.wikidata.org/sparql");
	url.searchParams.set("format", "json");
	url.searchParams.set("query", consulta);
	return url.toString();
}
/** MBID → nome do arquivo da foto no Commons, sem codificação de URL. */
function fotosDaResposta(resposta) {
	const fotos = /* @__PURE__ */ new Map();
	for (const { mbid, foto } of resposta.results?.bindings ?? []) {
		const [, arquivo] = foto?.value.split(CAMINHO_DO_COMMONS) ?? [];
		if (mbid && arquivo) fotos.set(mbid.value, decodeURIComponent(arquivo));
	}
	return fotos;
}
/** De quais grupos (P463) cada artista faz parte, tudo pelo MBID. */
function urlDosGrupos(mbids) {
	const valores = mbids.map((id) => JSON.stringify(id)).join(" ");
	const url = new URL("https://query.wikidata.org/sparql");
	url.searchParams.set("format", "json");
	url.searchParams.set("query", `SELECT DISTINCT ?mbid ?grupo WHERE { VALUES ?mbid { ${valores} } ?item wdt:P434 ?mbid ; wdt:P463 ?g . ?g wdt:P434 ?grupo . }`);
	return url.toString();
}
/** MBID do artista → MBIDs dos grupos dele; quem não tem fica de fora. */
function gruposDaResposta(resposta) {
	const grupos = /* @__PURE__ */ new Map();
	for (const { mbid, grupo } of resposta.results?.bindings ?? []) grupos.set(mbid.value, [...grupos.get(mbid.value) ?? [], grupo.value]);
	return grupos;
}
/** Ao vivo, coletânea, remix e EP: não são discos originais. */
const FORA_DOS_ORIGINAIS = [
	"Q209939",
	"Q222910",
	"Q963099",
	"Q169930"
];
/**
* Os álbuns (P31) com release group (P436) de cada artista (P175), o que tem
* artigo em mais Wikipedias primeiro.
*/
function urlDosDiscos(artistas) {
	const valores = artistas.map((id) => JSON.stringify(id)).join(" ");
	const fora = FORA_DOS_ORIGINAIS.map((id) => `wd:${id}`).join(" ");
	const consulta = `SELECT ?artista ?disco (SAMPLE(COALESCE(?pt, ?en, ?mul)) AS ?titulo) (MAX(?n) AS ?artigos) WHERE { VALUES ?artista { ${valores} } ?a wdt:P434 ?artista . ?album wdt:P175 ?a ; wdt:P31 wd:Q482994 ; wdt:P436 ?disco ; wikibase:sitelinks ?n . ` + [
		"pt",
		"en",
		"mul"
	].map((l) => `OPTIONAL { ?album rdfs:label ?${l} FILTER(LANG(?${l}) = "${l}") } `).join("") + `FILTER NOT EXISTS { VALUES ?fora { ${fora} } ?album (wdt:P31|wdt:P7937) ?fora } } GROUP BY ?artista ?disco ORDER BY DESC(?artigos) ?disco`;
	const url = new URL("https://query.wikidata.org/sparql");
	url.searchParams.set("format", "json");
	url.searchParams.set("query", consulta);
	return url.toString();
}
/** "Criolo Doido Live in SP": o ao vivo que o Wikidata não marca como tal. */
const AO_VIVO = /\b(ao vivo|live (at|from|in))\b/i;
/** Os discos por artista, na ordem da resposta; sem título, fica de fora. */
function discosDaResposta(resposta) {
	const porArtista = /* @__PURE__ */ new Map();
	for (const { artista, disco, titulo } of resposta.results?.bindings ?? []) {
		if (!titulo || AO_VIVO.test(titulo.value)) continue;
		const discos = porArtista.get(artista.value) ?? [];
		discos.push({
			id: disco.value,
			titulo: titulo.value.replace(/\s*\((?:álbum|album)[^)]*\)$/i, "")
		});
		porArtista.set(artista.value, discos);
	}
	return porArtista;
}
/** A descrição curta do artista em português, pelo MBID (P434). */
function urlDaDescricaoDoArtista(mbid) {
	const consulta = `SELECT ?descricao WHERE { ?item wdt:P434 ${JSON.stringify(mbid)} ; schema:description ?descricao . FILTER(LANG(?descricao) IN ("pt-br", "pt")) } ORDER BY DESC(LANG(?descricao)) LIMIT 1`;
	const url = new URL("https://query.wikidata.org/sparql");
	url.searchParams.set("format", "json");
	url.searchParams.set("query", consulta);
	return url.toString();
}
/** "rapper brasileiro" vira "Rapper brasileiro"; null sem descrição. */
function descricaoDaResposta(resposta) {
	const texto = resposta.results?.bindings[0]?.descricao?.value.trim();
	return texto ? texto[0].toLocaleUpperCase("pt-BR") + texto.slice(1) : null;
}
/**
* A página do disco em cada fonte que o Wikidata liga por código: o item da
* fonte, a propriedade e o endereço.
*/
const PAGINAS = {
	Q31181: {
		propriedade: "P1729",
		url: (c) => `https://www.allmusic.com/album/${c}`
	},
	Q48989591: {
		propriedade: "P7067",
		url: (c) => `https://www.albumoftheyear.org/album/${c}`
	},
	Q150248: {
		propriedade: "P1712",
		url: (c) => `https://www.metacritic.com/${c}`
	},
	Q4778122: {
		propriedade: "P8435",
		url: (c) => `http://www.anydecentmusic.com/review/${c}/_.aspx`
	}
};
/**
* Notas da crítica (P444), prêmios (P166) e indicações (P1411) do álbum, pelo
* release group (P436), com os rótulos em português ou, sem ele, em inglês. A
* nota traz o link da referência (P854), e as páginas das fontes vêm à parte,
* porque há disco com a página e sem a nota (decisão 0064).
*/
function urlDasAvaliacoes(releaseGroup) {
	const paginas = Object.entries(PAGINAS).map(([id, { propriedade }]) => `(wdt:${propriedade} wd:${id})`).join(" ");
	const consulta = `SELECT ?tipo ?item ?itemLabel ?nota ?quando ?url WHERE { ?album wdt:P436 ${JSON.stringify(releaseGroup)} . { ?album p:P166 ?d . ?d ps:P166 ?item . BIND("premio" AS ?tipo) } UNION { ?album p:P1411 ?d . ?d ps:P1411 ?item . BIND("indicacao" AS ?tipo) } UNION { ?album p:P444 ?d . ?d ps:P444 ?nota . OPTIONAL { ?d pq:P447 ?item } OPTIONAL { ?d prov:wasDerivedFrom/pr:P854 ?url } BIND("nota" AS ?tipo) } UNION { VALUES (?ligacao ?item) { ${paginas} } ?album ?ligacao ?nota . BIND(?album AS ?d) BIND("pagina" AS ?tipo) } OPTIONAL { ?d pq:P585 ?quando } SERVICE wikibase:label { bd:serviceParam wikibase:language "pt-br,pt,mul,en" . } }`;
	const url = new URL("https://query.wikidata.org/sparql");
	url.searchParams.set("format", "json");
	url.searchParams.set("query", consulta);
	return url.toString();
}
const TIPOS = [
	"nota",
	"premio",
	"indicacao",
	"pagina"
];
/** O link da nota ou o da página; null se não der para confiar nele. */
function linkDaAvaliacao(tipo, id, { nota, url }) {
	if (tipo === "nota") return enderecoWeb(url?.value);
	if (tipo !== "pagina" || !id || !Object.hasOwn(PAGINAS, id)) return null;
	return nota && /^[\w./-]+$/.test(nota.value) ? PAGINAS[id].url(nota.value) : null;
}
function avaliacoesDaResposta(resposta) {
	return (resposta.results?.bindings ?? []).flatMap((linha) => {
		const tipo = TIPOS.find((t) => t === linha.tipo.value);
		if (!tipo) return [];
		const id = linha.item?.value.split("/").at(-1) ?? null;
		const rotulo = linha.itemLabel?.value;
		const url = linkDaAvaliacao(tipo, id, linha);
		if (tipo === "pagina" && !url) return [];
		return [{
			tipo,
			id,
			nome: rotulo && rotulo !== id ? rotulo : null,
			ano: anoDoWikidata(linha.quando),
			...linha.nota && tipo !== "pagina" ? { nota: linha.nota.value } : {},
			...url ? { url } : {}
		}];
	});
}
/**
* Prêmios (P166) e indicações (P1411) do artista pelo MBID (P434), com o
* ano (P585) e a obra (P1686), rotulados em português ou em inglês.
*/
function urlDosPremiosDoArtista(mbid) {
	const consulta = `SELECT ?tipo ?item ?itemLabel ?quando ?obra ?obraLabel WHERE { ?a wdt:P434 ${JSON.stringify(mbid)} . { ?a p:P166 ?d . ?d ps:P166 ?item . BIND("premio" AS ?tipo) } UNION { ?a p:P1411 ?d . ?d ps:P1411 ?item . BIND("indicacao" AS ?tipo) } OPTIONAL { ?d pq:P585 ?quando } OPTIONAL { ?d pq:P1686 ?obra } SERVICE wikibase:label { bd:serviceParam wikibase:language "pt-br,pt,en" . } }`;
	const url = new URL("https://query.wikidata.org/sparql");
	url.searchParams.set("format", "json");
	url.searchParams.set("query", consulta);
	return url.toString();
}
/** Sem rótulo nas três línguas, o serviço devolve o próprio QID. */
function rotulo(campo, item) {
	const id = item?.value.split("/").at(-1);
	const valor = campo?.value;
	return valor && valor !== id ? valor : null;
}
/** O ano de uma data do Wikidata; null sem data ou com uma que não lê. */
function anoDoWikidata(quando) {
	const ano = quando ? Number(quando.value.slice(0, 4)) : NaN;
	return Number.isFinite(ano) ? ano : null;
}
function premiosDaResposta(resposta) {
	return (resposta.results?.bindings ?? []).flatMap((linha) => {
		const tipo = linha.tipo.value;
		if (tipo !== "premio" && tipo !== "indicacao") return [];
		return [{
			tipo,
			id: linha.item?.value.split("/").at(-1) ?? null,
			nome: rotulo(linha.itemLabel, linha.item),
			ano: anoDoWikidata(linha.quando),
			obra: rotulo(linha.obraLabel, linha.obra)
		}];
	});
}
/** Os artigos em português e em inglês do álbum, pelo release group (P436). */
function urlDosArtigosDoDisco(releaseGroup) {
	const consulta = `SELECT ?album ?lingua ?titulo WHERE { ?album wdt:P436 ${JSON.stringify(releaseGroup)} . VALUES (?site ?lingua) { (<https://pt.wikipedia.org/> "pt") (<https://en.wikipedia.org/> "en") } ?artigo schema:about ?album ; schema:isPartOf ?site ; schema:name ?titulo . }`;
	const url = new URL("https://query.wikidata.org/sparql");
	url.searchParams.set("format", "json");
	url.searchParams.set("query", consulta);
	return url.toString();
}
/**
* Os títulos do artigo do disco. Uma reedição com artigo próprio pode apontar
* para o mesmo release group ("OK Computer OKNOTOK 1997 2017"): fica o item
* com o título do disco, sem contar "(álbum)".
*/
function artigosDoItemCerto(resposta, tituloDoDisco) {
	const porItem = /* @__PURE__ */ new Map();
	for (const { album, lingua, titulo } of resposta.results?.bindings ?? []) {
		const artigos = porItem.get(album.value) ?? {};
		if (lingua.value === "pt" || lingua.value === "en") artigos[lingua.value] = titulo.value;
		porItem.set(album.value, artigos);
	}
	const itens = [...porItem.values()];
	const procurado = normalizar(tituloDoDisco);
	const temOTitulo = (artigos) => [artigos.pt, artigos.en].some((t) => t && normalizar(t.replace(/\s*\([^)]*\)$/, "")) === procurado);
	return itens.find(temOTitulo) ?? itens[0] ?? {};
}
function criarWikidata(cliente) {
	return {
		/**
		* As fotos dos artistas, por MBID; quem não tem P18 fica de fora. Uma
		* lista vazia não vai à rede.
		*/
		async fotosDosArtistas(mbids, opcoes = {}) {
			if (mbids.length === 0) return {
				dado: /* @__PURE__ */ new Map(),
				vencido: false
			};
			const r = await cliente.obter({
				...opcoes,
				fonte: "Wikidata",
				tipo: "wikidata",
				url: urlDasFotos(mbids)
			});
			return {
				...r,
				dado: fotosDaResposta(r.dado)
			};
		},
		/** Os grupos de cada artista, por MBID; quem não tem fica de fora. */
		async gruposDosArtistas(mbids, opcoes = {}) {
			if (mbids.length === 0) return {
				dado: /* @__PURE__ */ new Map(),
				vencido: false
			};
			const r = await cliente.obter({
				...opcoes,
				fonte: "Wikidata",
				tipo: "wikidata",
				url: urlDosGrupos(mbids)
			});
			return {
				...r,
				dado: gruposDaResposta(r.dado)
			};
		},
		/** Os álbuns de cada artista, por MBID; quem não tem fica de fora. */
		async discosDosArtistas(artistas, opcoes = {}) {
			const r = await cliente.obter({
				...opcoes,
				fonte: "Wikidata",
				tipo: "wikidata",
				url: urlDosDiscos(artistas)
			});
			return {
				...r,
				dado: discosDaResposta(r.dado)
			};
		},
		/** O que o artista é, em português ("Rapper brasileiro"); null sem ela. */
		async descricaoDoArtista(mbid, opcoes = {}) {
			const r = await cliente.obter({
				...opcoes,
				fonte: "Wikidata",
				tipo: "wikidata",
				url: urlDaDescricaoDoArtista(mbid)
			});
			return {
				...r,
				dado: descricaoDaResposta(r.dado)
			};
		},
		/** Notas, prêmios e indicações de um álbum; vazia quando não há. */
		async avaliacoes(releaseGroup, opcoes = {}) {
			const r = await cliente.obter({
				...opcoes,
				fonte: "Wikidata",
				tipo: "wikidata",
				url: urlDasAvaliacoes(releaseGroup)
			});
			return {
				...r,
				dado: avaliacoesDaResposta(r.dado)
			};
		},
		/** Prêmios e indicações da carreira do artista; vazia quando não há. */
		async premiosDoArtista(mbid, opcoes = {}) {
			const r = await cliente.obter({
				...opcoes,
				fonte: "Wikidata",
				tipo: "wikidata",
				url: urlDosPremiosDoArtista(mbid)
			});
			return {
				...r,
				dado: premiosDaResposta(r.dado)
			};
		},
		/** Os títulos do artigo do disco, em português e em inglês. */
		async artigosDoDisco(releaseGroup, titulo, opcoes = {}) {
			const r = await cliente.obter({
				...opcoes,
				fonte: "Wikidata",
				tipo: "wikidata",
				url: urlDosArtigosDoDisco(releaseGroup)
			});
			return {
				...r,
				dado: artigosDoItemCerto(r.dado, titulo)
			};
		},
		/**
		* Os títulos do artigo na Wikipedia em português e em inglês, pelos
		* sitelinks do item. Sem artigo numa língua, ela fica de fora.
		*/
		async artigosDaWikipedia(qid, opcoes = {}) {
			const url = new URL("https://www.wikidata.org/w/api.php");
			url.searchParams.set("action", "wbgetentities");
			url.searchParams.set("ids", qid);
			url.searchParams.set("props", "sitelinks");
			url.searchParams.set("sitefilter", "ptwiki|enwiki");
			url.searchParams.set("format", "json");
			const r = await cliente.obter({
				...opcoes,
				fonte: "Wikidata",
				tipo: "wikidata",
				url: url.toString()
			});
			const links = r.dado.entities?.[qid]?.sitelinks ?? {};
			const artigos = {};
			if (links.ptwiki?.title) artigos.pt = links.ptwiki.title;
			if (links.enwiki?.title) artigos.en = links.enwiki.title;
			return {
				...r,
				dado: artigos
			};
		}
	};
}
// src/api/pacote.ts
/** Quantos discos de estúdio de um artista entram na fila de uma vez. */
const FILHOS = 40;
/** No servidor ninguém espera na tela: as escutas têm tempo para chegar. */
const ESPERA_DAS_ESCUTAS_MS = 2e4;
const link = (r) => ({
	type: r.type,
	...r.url && { url: { resource: r.url.resource } },
	...r.ended && { ended: true }
});
const relacao = (r) => ({
	...link(r),
	...r.direction && { direction: r.direction },
	...r["target-type"] && { "target-type": r["target-type"] },
	...r.artist && { artist: {
		id: r.artist.id,
		name: r.artist.name
	} },
	...r.begin && { begin: r.begin },
	...r.end && { end: r.end },
	...r.attributes?.length && { attributes: r.attributes }
});
const contagens = (lista) => lista?.map(({ name, count }) => ({
	name,
	count
}));
const grupo = (g) => ({
	id: g.id,
	"primary-type": g["primary-type"],
	"secondary-types": g["secondary-types"],
	"first-release-date": g["first-release-date"]
});
/**
* Só os campos que os tipos de musicbrainz.ts declaram: as edições de um disco
* famoso passam de 180 KB, quase tudo que o app nunca lê.
*/
function enxugar(tipo, resposta) {
	if (tipo === "artista") {
		const a = resposta;
		return {
			id: a.id,
			name: a.name,
			country: a.country,
			type: a.type,
			disambiguation: a.disambiguation,
			area: a.area && { name: a.area.name },
			"begin-area": a["begin-area"] && { name: a["begin-area"].name },
			"life-span": a["life-span"],
			genres: contagens(a.genres),
			tags: contagens(a.tags),
			relations: a.relations?.map(relacao)
		};
	}
	if (tipo === "discografia") {
		const p = resposta;
		return {
			"release-group-count": p["release-group-count"],
			"release-groups": p["release-groups"].map((g) => ({
				...grupo(g),
				title: g.title,
				...g.disambiguation && { disambiguation: g.disambiguation }
			}))
		};
	}
	if (tipo === "edicoes" && "releases" in resposta) {
		const p = resposta;
		return {
			"release-count": p["release-count"],
			releases: p.releases.map((e) => ({
				id: e.id,
				title: e.title,
				...e.disambiguation && { disambiguation: e.disambiguation },
				date: e.date,
				country: e.country,
				status: e.status,
				...e.barcode && { barcode: e.barcode },
				...e["release-group"] && { "release-group": grupo(e["release-group"]) },
				relations: e.relations?.map(link),
				media: e.media?.map((m) => ({
					format: m.format,
					"track-count": m["track-count"]
				}))
			}))
		};
	}
	if (tipo === "edicoes") {
		const a = resposta;
		return {
			...grupo(a),
			title: a.title,
			disambiguation: a.disambiguation,
			"artist-credit": a["artist-credit"]?.map((c) => ({
				name: c.name,
				joinphrase: c.joinphrase,
				artist: {
					id: c.artist.id,
					name: c.artist.name
				}
			})),
			genres: contagens(a.genres),
			tags: contagens(a.tags),
			relations: a.relations?.map(link)
		};
	}
	if (tipo === "faixas") {
		const e = resposta;
		return {
			id: e.id,
			title: e.title,
			date: e.date,
			media: e.media.map((m) => ({
				position: m.position,
				format: m.format,
				...m.tracks && { tracks: m.tracks.map((f) => ({
					id: f.id,
					number: f.number,
					position: f.position,
					title: f.title,
					length: f.length,
					recording: {
						id: f.recording.id,
						title: f.recording.title
					}
				})) }
			})),
			"label-info": e["label-info"]?.map((s) => ({ label: s.label && {
				id: s.label.id,
				name: s.label.name
			} })),
			relations: e.relations?.map(relacao)
		};
	}
	return resposta;
}
/** Um cliente sem cache, que anota cada resposta. */
function criarGravador({ filas, signal, esperaBaseMs }) {
	const respostas = {};
	return {
		cliente: { async obter(pedido) {
			const { fonte, url, tipo, resumir } = pedido;
			const corpo = pedido.corpo === void 0 ? void 0 : JSON.stringify(pedido.corpo);
			const lido = await (await comTentativas(fonte, async () => {
				await filas[fonte]?.vez({ signal });
				return fetch(url, {
					signal,
					method: corpo === void 0 ? "GET" : "POST",
					body: corpo,
					headers: {
						"User-Agent": IDENTIFICADOR,
						Accept: "application/json",
						...corpo !== void 0 && { "Content-Type": "application/json" }
					}
				});
			}, {
				signal,
				esperaBaseMs
			})).json().catch(() => {
				throw erroDaResposta(fonte, 502);
			});
			const dado = resumir ? resumir(lido) : enxugar(tipo, lido);
			respostas[corpo === void 0 ? url : url + "#" + corpo] = {
				tipo,
				dado
			};
			return {
				dado,
				vencido: false
			};
		} },
		respostas
	};
}
const semNada = {
	artista: null,
	ano: null,
	pais: null,
	tipo_do_artista: null,
	desambiguacao: null
};
async function montarArtista(id, fontes) {
	const { cliente, respostas } = criarGravador(fontes);
	const musicbrainz = criarMusicBrainz(cliente);
	const artista = (await musicbrainz.artista(id)).dado;
	const originais = discosDaDiscografia((await musicbrainz.discografia(id)).dado.grupos).filter((d) => d.tipo === "estudio");
	const doMusicBrainz = { ...respostas };
	const parecidos = await montarParecidos(id, cliente, respostas).catch((erro) => {
		if (erro instanceof ErroApi) return {};
		throw erro;
	});
	return {
		respostas: {
			...doMusicBrainz,
			...parecidos
		},
		nomes: [{
			...semNada,
			tipo: "artista",
			id,
			nome: artista.name,
			busca: normalizar(artista.name),
			pais: artista.country ?? null,
			tipo_do_artista: artista.type ?? null,
			desambiguacao: artista.disambiguation || null
		}, ...originais.map((d) => ({
			...semNada,
			tipo: "album",
			id: d.id,
			nome: d.titulo,
			busca: normalizar(d.titulo),
			artista: artista.name,
			ano: anoDe(d.data)
		}))],
		filhos: originais.slice(0, FILHOS).map((d) => d.id)
	};
}
/** A lista de parecidos, já com o disco que os Recomendados mostram. */
async function montarParecidos(id, cliente, respostas) {
	const listenbrainz = criarListenBrainz(cliente);
	const antes = new Set(Object.keys(respostas));
	const parecidos = (await listenbrainz.artistasParecidos(id)).dado;
	const chave = Object.keys(respostas).find((c) => !antes.has(c));
	if (parecidos.length === 0) return { [chave]: {
		tipo: "listenbrainz",
		dado: []
	} };
	const discos = await discosRecomendados(parecidos.map((a) => a.id), {
		wikidata: criarWikidata(cliente),
		listenbrainz
	}, { esperaMs: ESPERA_DAS_ESCUTAS_MS });
	return { [chave]: {
		tipo: "listenbrainz",
		dado: parecidos.map((a) => ({
			...a,
			disco: discos.get(a.id) ?? null
		}))
	} };
}
async function montarAlbum(id, fontes) {
	const { cliente, respostas } = criarGravador(fontes);
	const musicbrainz = criarMusicBrainz(cliente);
	const album = (await musicbrainz.album(id)).dado;
	const edicoes = (await musicbrainz.edicoes(id)).dado;
	const data = album["first-release-date"] ?? null;
	const original = edicaoExibida(edicoesDoAlbum(edicoes, data), null);
	if (original) await musicbrainz.faixas(original.edicao.id);
	return {
		respostas,
		nomes: tipoDeLancamento(album) === "estudio" ? [{
			...semNada,
			tipo: "album",
			id,
			nome: album.title,
			busca: normalizar(album.title),
			artista: (album["artist-credit"] ?? []).map((c) => c.name + (c.joinphrase ?? "")).join(""),
			ano: anoDe(data)
		}] : [],
		filhos: []
	};
}
/** `mbid-…/mbid-…-123_thumb250.jpg`, no endereço para onde a capa aponta. */
const CAPA_NO_ARCHIVE = /\/(mbid-[0-9a-f-]{36}\/mbid-[0-9a-f-]{36}-\d+)_thumb250\.jpg$/;
/** O caminho da capa, sem baixar a imagem; null se o disco não tem capa. */
async function acharCapa(album, signal) {
	const resposta = await fetch(`https://coverartarchive.org/release-group/${album}/front-250`, {
		redirect: "manual",
		signal,
		headers: { "User-Agent": IDENTIFICADOR }
	});
	await resposta.body?.cancel();
	if (resposta.status === 404) return null;
	const caminho = CAPA_NO_ARCHIVE.exec(resposta.headers.get("Location") ?? "")?.[1];
	if (!caminho) throw erroDaResposta("Cover Art Archive", resposta.status);
	return caminho;
}
// scripts/funcao-catalogo/rodada.ts
/** O limite das fontes é de um por segundo; a folga cobre o relógio. */
const INTERVALO_MS = 1100;
const CAPAS_AO_MESMO_TEMPO = 3;
function filasDasFontes() {
	return {
		MusicBrainz: new Fila(INTERVALO_MS),
		ListenBrainz: new Fila(INTERVALO_MS),
		Wikidata: new Fila(INTERVALO_MS)
	};
}
const naoExiste = (erro) => erro instanceof ErroApi && (erro.status === 404 || erro.status === 400);
async function rodada(banco, fontes, acabou) {
	const resumo = {
		artistas: 0,
		albuns: 0,
		capas: 0,
		falhas: 0
	};
	async function esvaziar(tipos) {
		while (!acabou()) {
			const item = await banco.pegar(tipos);
			if (!item) return;
			try {
				if (item.tipo === "capa") {
					await banco.guardarCapa(item.id, await acharCapa(item.id, fontes.signal));
					resumo.capas++;
				} else if (item.tipo === "artista") {
					await banco.guardar(item, await montarArtista(item.id, fontes));
					resumo.artistas++;
				} else {
					await banco.guardar(item, await montarAlbum(item.id, fontes));
					resumo.albuns++;
				}
			} catch (erro) {
				resumo.falhas++;
				await banco.falhou(item, naoExiste(erro));
			}
		}
	}
	await Promise.all([esvaziar(["artista", "album"]), ...Array.from({ length: CAPAS_AO_MESMO_TEMPO }, () => esvaziar(["capa"]))]);
	return resumo;
}
// scripts/funcao-catalogo/entrada.ts
/** Nada novo começa depois disto: a rodada seguinte sai aos 120 s. */
const COMECAR_ATE_MS = 9e4;
/** O que ficou preso para aqui; o Supabase encerra a função aos 150 s. */
const PARAR_EM_MS = 115e3;
async function chamar(funcao, corpo) {
	const chave = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
	const resposta = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/${funcao}`, {
		method: "POST",
		headers: {
			apikey: chave,
			Authorization: `Bearer ${chave}`,
			"Content-Type": "application/json"
		},
		body: JSON.stringify(corpo)
	});
	if (!resposta.ok) throw new Error(`${funcao} ${resposta.status}: ${await resposta.text()}`);
	const texto = await resposta.text();
	return texto ? JSON.parse(texto) : null;
}
const banco = {
	async pegar(tipos) {
		return (await chamar("catalogo_pegar", { p_tipos: tipos }))[0] ?? null;
	},
	async guardar(item, { respostas, nomes, filhos }) {
		await chamar("catalogo_guardar", {
			p_tipo: item.tipo,
			p_id: item.id,
			p_respostas: respostas,
			p_nomes: nomes,
			p_filhos: filhos,
			p_prioridade: item.prioridade
		});
	},
	async guardarCapa(album, caminho) {
		await chamar("catalogo_guardar_capa", {
			p_id: album,
			p_caminho: caminho
		});
	},
	async falhou(item, desistir) {
		await chamar("catalogo_falhou", {
			p_tipo: item.tipo,
			p_id: item.id,
			p_desistir: desistir
		});
	}
};
Deno.serve(async (pedido) => {
	const segredo = Deno.env.get("SEGREDO_DA_TAREFA");
	if (!segredo || !iguaisEmTempoConstante(pedido.headers.get("x-segredo") ?? "", segredo)) return new Response("não autorizado", { status: 401 });
	const inicio = Date.now();
	try {
		return Response.json(await rodada(banco, {
			filas: filasDasFontes(),
			signal: AbortSignal.timeout(PARAR_EM_MS)
		}, () => Date.now() - inicio > COMECAR_ATE_MS));
	} catch (erro) {
		return Response.json({ erro: erro instanceof Error ? erro.message : "erro" }, { status: 500 });
	}
});
