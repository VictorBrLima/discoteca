# 0011 — Bancos próprios no Dev

6 dez 2026 · aceita

O servidor local (Dev) usa os bancos `discoteca-dev` e `discoteca-dev-cache`, e não os nomes do PRD. O `localhost` já tem um IndexedDB separado do site publicado, mas o nome próprio deixa claro, ao inspecionar o navegador, de qual ambiente são os dados. A regra fica em `src/ambiente.ts`, e um teste confere que nenhum nome de banco se repete entre Dev, QA e PRD.

Alternativa descartada: usar os nomes do PRD no Dev. Funcionaria, mas confunde quem olha o banco no navegador.
