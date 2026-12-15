# RAI MOTION · edição no navegador

[Abrir o editor](https://lucaskraa.github.io/rai-motion/)

Use Chrome ou Edge atualizado no computador. Importe uma música e, se quiser, uma capa. Defina o início e a duração, confira a prévia e escolha **Exportar MP4** → **Baixar MP4**. Mantenha a aba aberta. Não precisa instalar nada. O áudio e a capa ficam no navegador e se perdem ao recarregar a página. Sem faixa, o vídeo sai sem som.

- Formatos vertical, horizontal e quadrado. Recortes de 1 a 60 s, música de até 10 min. Prefira clipes curtos em 30 FPS em máquinas mais lentas.
- Letras manuais: uma por linha, no formato de segundos relativos ao recorte, por exemplo: `2.5 | Chegou a maré`.
- Análise espectral e estimativa de batidas locais, não IA generativa. React, Remotion Player, projeção de perspectiva com Three.js e composição Canvas compartilhada entre prévia e exportação.
- O navegador precisa de WebCodecs com codificação H.264. Mediabunny gera MP4 com AAC (inclui alternativa FFmpeg/WASM para áudio). O teste de navegador validou um recorte de 1,5 s com capa e som sintéticos em 1080×1920, 30 fps.

## Desenvolvimento
Node 22+: `npm ci`, `npm run dev` e abra /editor.html. `npm test` testa a análise musical. `npm run build` cria dist; para publicar na raiz da branch main, copie dist/editor.html para index.html e dist/assets para assets, mantendo .nojekyll. A pasta server contém também o renderizador Node legado, independente do editor web; npm run smoke testa apenas esse caminho alternativo.

### Montagem musical
O navegador analisa o recorte e combina ataques, energia, graves e agudos para escolher durações, fotos e movimento. Não interpreta letras nem pesquisa a web a cada edição. O botão Variar seleção de fotos troca as imagens sem alterar os tempos. As fotos originais são carregadas do próprio site; a faixa nunca é enviada. A capa personalizada aparece no player. Para publicar, copie também dist/photos para photos.

Fotografias de referência do Unsplash (arquivos originais, sem geração por IA):
- https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1920&q=85
- https://images.unsplash.com/photo-1473116763249-2faaef81ccda?w=1920&q=85
- https://images.unsplash.com/photo-1500375592092-40eb2168fd21?w=1920&q=85
- https://images.unsplash.com/photo-1502680390469-be75c86b636f?w=1920&q=85
- https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1920&q=85
- https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1920&q=85
- https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=1920&q=85
- https://images.unsplash.com/photo-1519046904884-53103b34b206?w=1920&q=85
