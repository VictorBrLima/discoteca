"""Acha o rosto nas fotos dos artistas e grava o corte de cada uma (decisão 0081).

Uso:   python3 -m venv /tmp/rosto-venv
       /tmp/rosto-venv/bin/pip install opencv-python-headless==5.1.0 numpy
       /tmp/rosto-venv/bin/python scripts/enquadrar-fotos.py
       ... --minutos 10    para de baixar depois de dez minutos
       ... --so-cortes     refaz os cortes com as fotos já baixadas

Saída: src/dados/enquadramentos.json, que o app lê por
       src/componentes/enquadramento.ts.

Entram as fotos dos artistas do índice de busca e das trilhas, as de todo
artista brasileiro com MusicBrainz no Wikidata e, por último, as do Explorar.
Quem já está no arquivo não é baixado de novo: dá para rodar em pedaços, e uma
foto nova entra na rodada seguinte.

É o único script em Python do repositório porque o detector (YuNet, licença
MIT) já vem pronto no OpenCV. O Wikimedia aceita perto de uma miniatura por
segundo: a primeira carga leva perto de uma hora, sem contar o Explorar.
"""

import argparse
import hashlib
import http.client
import json
import math
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

import cv2

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / "src/dados/enquadramentos.json"
# A mesma identificação de scripts/rede.ts (decisão 0014).
UA = "Discoteca/0.1 (https://github.com/VictorBrLima/discoteca)"
MODELO = "https://huggingface.co/opencv/face_detection_yunet/resolve/main/face_detection_yunet_2023mar.onnx"
MODELO_SHA256 = "8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4"
MBID = re.compile(r"[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}")


def abrir(url):
    pedido = urllib.request.Request(url, headers={"User-Agent": UA})
    return urllib.request.urlopen(pedido, timeout=70)


# ---- Que fotos ----


def fotos_do_sparql(consulta):
    url = "https://query.wikidata.org/sparql?" + urllib.parse.urlencode(
        {"format": "json", "query": consulta}
    )
    linhas = json.load(abrir(url))["results"]["bindings"]
    return [
        urllib.parse.unquote(linha["f"]["value"].split("Special:FilePath/")[1])
        for linha in linhas
    ]


def artistas_dos(caminhos):
    """Os `artistaId` dos arquivos de dados do app."""
    ids = set()
    for caminho in caminhos:
        texto = caminho.read_text()
        for trecho in re.findall(r'"?artistaId"?:\s*["\']([^"\']+)', texto):
            ids.update(MBID.findall(trecho))
    return sorted(ids)


def fotos_dos(ids):
    """As fotos (P18) dos artistas, pelo MBID (P434), um lote por vez."""
    for i in range(0, len(ids), 150):
        valores = " ".join(f'"{mbid}"' for mbid in ids[i : i + 150])
        yield from fotos_do_sparql(
            f"SELECT DISTINCT ?f WHERE {{ VALUES ?m {{ {valores} }} ?i wdt:P434 ?m ; wdt:P18 ?f }}"
        )
        time.sleep(1)


def fotos_a_enquadrar():
    ponteiro = json.loads((RAIZ / "src/api/indice-atual.json").read_text())
    indice = json.loads((RAIZ / "public" / ponteiro["arquivo"]).read_text())
    do_indice = [a["foto"] for a in indice["artistas"] if a.get("foto")]

    # Quem tem gênero musical primeiro: o Pelé também está no MusicBrainz.
    brasileiros = fotos_do_sparql(
        "SELECT ?f (MAX(?s) AS ?n) (MAX(?m) AS ?musico) WHERE { "
        "?i wdt:P434 [] ; wdt:P18 ?f ; wikibase:sitelinks ?s . "
        "{ ?i wdt:P27 wd:Q155 } UNION { ?i wdt:P495 wd:Q155 } "
        "BIND(IF(EXISTS { ?i wdt:P136 [] }, 1, 0) AS ?m) } "
        "GROUP BY ?f ORDER BY DESC(?musico) DESC(?n)"
    )

    das_trilhas = list(
        fotos_dos(artistas_dos((RAIZ / "src/dados/trilhas").glob("*.json")))
    )

    # Os três primeiros intercalados: parar no meio deixa um pouco de cada.
    grupos = [do_indice, das_trilhas, brasileiros]
    for i in range(max(map(len, grupos))):
        yield from (grupo[i] for grupo in grupos if i < len(grupo))
    yield from fotos_dos(artistas_dos((RAIZ / "public/paginas").glob("*.json")))


# ---- A foto ----


def enderecos(arquivo):
    """A miniatura de 500px ou, se o original é menor, a maior que ele dá."""
    nome = arquivo.replace(" ", "_")
    nome = nome[0].upper() + nome[1:]
    resumo = hashlib.md5(nome.encode()).hexdigest()
    codigo = urllib.parse.quote(nome, safe="")
    # Para onde o Special:FilePath leva hoje, só nas larguras que ele serve.
    base = "https://thumb.wikimedia.org/wikipedia/commons/thumb"
    return [
        f"{base}/{resumo[0]}/{resumo[:2]}/{codigo}/{largura}px-{codigo}"
        for largura in (500, 330, 250, 120)
    ]


def baixar(arquivo, destino, fim):
    """Baixa a foto; False se o Commons não a tem ou se o tempo acabou."""
    for url in enderecos(arquivo):
        while time.time() < fim:
            try:
                destino.write_bytes(abrir(url).read())
                return True
            except urllib.error.HTTPError as erro:
                # 4xx: a foto é menor que essa largura, ou não existe.
                if erro.code != 429 and erro.code < 500:
                    break
                time.sleep(int(erro.headers.get("Retry-After") or 10))
            except (OSError, http.client.HTTPException):
                time.sleep(3)
    return False


# ---- O rosto e o corte ----


def criar_detector(pasta):
    modelo = pasta / "yunet.onnx"
    if not modelo.exists():
        modelo.write_bytes(abrir(MODELO).read())
    if hashlib.sha256(modelo.read_bytes()).hexdigest() != MODELO_SHA256:
        raise SystemExit(f"{modelo} não é o modelo esperado")
    return cv2.FaceDetectorYN.create(str(modelo), "", (320, 320), 0.6, 0.3, 50)


def rostos(detector, imagem):
    """Os rostos como (esquerda, topo, largura, altura), em pixels."""
    altura, largura = imagem.shape[:2]
    detector.setInputSize((largura, altura))
    _, achados = detector.detect(imagem)
    return [] if achados is None else [tuple(r[:4]) for r in achados.tolist()]


def distancia(rosto, x, y):
    """Do ponto ao lado mais longe do rosto, tido como um círculo."""
    esquerda, topo, largura, altura = rosto
    return (
        math.hypot(esquerda + largura / 2 - x, topo + altura / 2 - y)
        + max(largura, altura) / 2
    )


def corte_de(grupo, largura, altura):
    """O quadrado que centraliza o grupo, ou None se ele não cabe no círculo."""
    menor = min(largura, altura)
    x = (min(r[0] for r in grupo) + max(r[0] + r[2] for r in grupo)) / 2
    y = (min(r[1] for r in grupo) + max(r[1] + r[3] for r in grupo)) / 2
    raio = max(distancia(r, x, y) for r in grupo)

    def posicao(lado):
        return (
            min(max(x - lado / 2, 0), largura - lado),
            min(max(y - lado / 2, 0), altura - lado),
        )

    def desvio(lado):
        esquerda, topo = posicao(lado)
        return math.hypot(esquerda + lado / 2 - x, topo + lado / 2 - y) / lado

    # Folga em volta: um rosto sozinho leva os ombros; um grupo já é largo.
    # Nunca menos que um terço da foto, para não ampliar até borrar.
    lado = min(menor, raio * (6.4 if len(grupo) == 1 else 3))
    minimo = min(menor, max(raio * (4 if len(grupo) == 1 else 2.2), menor * 0.34))
    lado = max(lado, minimo)
    # Aproxima até o rosto ficar no meio (a até 6% do lado).
    while lado * 0.98 > minimo and desvio(lado) > 0.06:
        lado *= 0.98
    esquerda, topo = posicao(lado)
    centro = (esquerda + lado / 2, topo + lado / 2)
    if any(distancia(r, *centro) > lado * 0.5 for r in grupo):
        return None
    return esquerda, topo, lado


def melhor_corte(achados, largura, altura):
    """O corte com mais rostos inteiros e menos rostos cortados na borda."""
    if not achados:
        return None
    maior = max(r[3] for r in achados)
    principais = sorted(r for r in achados if r[3] >= maior * 0.45)
    melhor, melhor_nota = None, -math.inf
    for i in range(len(principais)):
        for j in range(i, len(principais)):
            corte = corte_de(principais[i : j + 1], largura, altura)
            if not corte:
                continue
            x, y, lado = corte
            centro = (x + lado / 2, y + lado / 2)
            nota = 0
            for rosto in principais:
                peso = rosto[3] / maior
                longe = distancia(rosto, *centro)
                if longe <= lado * 0.5:
                    nota += peso
                elif longe - max(rosto[2:]) < lado * 0.5:
                    nota -= peso * 0.6
            if nota > melhor_nota:
                melhor, melhor_nota = corte, nota
    # Um rosto grande demais ou colado na borda não cabe inteiro: o maior
    # quadrado, o mais perto dele que der.
    if melhor is None:
        x, y, w, h = max(achados, key=lambda r: r[3])
        lado = min(largura, altura)
        melhor = (
            min(max(x + w / 2 - lado / 2, 0), largura - lado),
            min(max(y + h / 2 - lado / 2, 0), altura - lado),
            lado,
        )
    return melhor


# ---- O arquivo ----


def chave(arquivo):
    """FNV-1a de 32 bits em hexadecimal; a mesma conta de enquadramento.ts."""
    resumo = 0x811C9DC5
    for byte in arquivo.encode():
        resumo = ((resumo ^ byte) * 0x01000193) & 0xFFFFFFFF
    return f"{resumo:08x}"


def gravar(cortes):
    linhas = ",\n".join(
        f'  "{c}": {json.dumps(v)}' for c, v in sorted(cortes.items())
    )
    # Troca de uma vez: interrompido no meio, o arquivo não fica pela metade.
    novo = SAIDA.with_suffix(".tmp")
    novo.write_text("{\n" + linhas + "\n}\n")
    novo.replace(SAIDA)


def main():
    opcoes = argparse.ArgumentParser()
    opcoes.add_argument("--minutos", type=float, default=600)
    opcoes.add_argument("--so-cortes", action="store_true")
    opcoes.add_argument("--pasta", type=Path, default=Path("/tmp/rosto-fotos"))
    opcoes = opcoes.parse_args()
    opcoes.pasta.mkdir(exist_ok=True)
    fim = time.time() + opcoes.minutos * 60

    cortes = json.loads(SAIDA.read_text()) if SAIDA.exists() else {}
    detector = criar_detector(opcoes.pasta)
    vistas = set()

    for arquivo in fotos_a_enquadrar():
        if arquivo in vistas or (chave(arquivo) in cortes and not opcoes.so_cortes):
            continue
        vistas.add(arquivo)
        destino = opcoes.pasta / chave(arquivo)
        if not destino.exists():
            if opcoes.so_cortes:
                continue
            if time.time() >= fim:
                break
            if not baixar(arquivo, destino, fim):
                continue
            time.sleep(0.5)
        imagem = cv2.imread(str(destino), cv2.IMREAD_COLOR)
        if imagem is None:
            continue
        altura, largura = imagem.shape[:2]
        corte = melhor_corte(rostos(detector, imagem), largura, altura)
        # Em milésimos da largura: o corte e a altura da foto. O 0 diz que a
        # foto foi vista e não tem rosto.
        cortes[chave(arquivo)] = (
            [round(v / largura * 1000) for v in (*corte, altura)] if corte else 0
        )
        if len(cortes) % 25 == 0:
            gravar(cortes)
    gravar(cortes)
    com_rosto = sum(1 for c in cortes.values() if c)
    print(f"{len(cortes)} fotos no arquivo, {com_rosto} com rosto", flush=True)


if __name__ == "__main__":
    main()
