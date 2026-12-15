# RAI MOTION

Editor audiovisual **local** para edits musicais de reggae, dub e surf. A linguagem visual original combina capas em perspectiva, vinil 3D, visualização espectral, tipografia e texturas analógicas. A prévia e o vídeo usam a mesma composição Remotion.

## Rodar no Windows, Linux ou macOS

Instale Node.js 22+ e FFmpeg (os comandos `ffmpeg` e `ffprobe` devem estar disponíveis no PATH). É preciso um navegador com WebGL e internet na primeira renderização para o Remotion obter o navegador de renderização, ou um Chrome compatível disponível localmente.

```bash
git clone https://github.com/lucaskraa/rai-motion.git
cd rai-motion
npm ci
npm run dev
```

Abra http://127.0.0.1:5173. Para usar a compilação de produção local, execute `npm run build` seguido de `npm start` e abra http://127.0.0.1:8787.

No Windows, uma forma de instalar os pré-requisitos é usar `winget install OpenJS.NodeJS.LTS` e `winget install Gyan.FFmpeg` no PowerShell, depois reabrir o terminal. Caso o download automático de Chromium falhe, defina `CHROME_PATH` com o caminho para um Chrome compatível. Exemplos:

```powershell
$env:CHROME_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
npm run dev
```

```bash
CHROME_PATH=/path/to/chrome npm run dev
```

## Fluxo

1. Importe uma faixa licenciada (até 100 MB e 10 minutos) e opcionalmente uma imagem de capa.
2. Edite título e artista; escolha Roots, Surf 2000 ou Dub Night. A sugestão de estilo usa o BPM estimado.
3. Selecione o modelo Vinil 3D ou Tipografia cinética, formato vertical, quadrado ou horizontal e 30/60 FPS.
4. Ajuste início, duração (1–60 segundos), intensidade das reações e frases com formato `0 | primeira frase`, `3.5 | segunda frase`. Os tempos são relativos ao recorte.
5. Veja a prévia sincronizada e navegue pela linha do tempo. Clique em Exportar MP4 e baixe quando terminar.

## Implementação

- React/Vite; Remotion Player e composição determinística com Three.js/@react-three/fiber.
- FFmpeg converte áudio e imagem; FFT local estima energia, graves e 24 bandas. Detecção de ataques musicais e estimativa de BPM são heurísticas, não separação de instrumentos nem um serviço de IA generativa.
- Renderização H.264/AAC por Remotion, verificação do arquivo por FFprobe. O servidor Node vincula-se apenas a 127.0.0.1.
- Arquivos de mídia e exportações ficam em `.renders/` (não enviados ao Git). A sessão de análise não sobrevive a reinícios; reimporte as mídias. Remova a pasta após fechar o servidor para liberar espaço.
- Use somente músicas, letras e capas para as quais possua autorização. Nenhuma música comercial ou vídeo de referência está incluído.
- A versão inicial não é um editor multifaixa, não gera vídeo por IA externa e não é compatível com exportação em GitHub Pages (o renderizador precisa do servidor Node local).

## Testes

```bash
npm test       # análise espectral, batidas, formatos e legendas
npm run build  # compilação de frontend
npm run smoke  # importa áudio e capa sintéticos, renderiza e verifica H.264/AAC
```

Para o smoke test, use Chrome compatível ou permita seu download; a renderização usa WebGL/SwiftShader. A exportação de clipes longos em 1080p/60 FPS pode consumir bastante CPU, memória e disco.

A verificação inicial confirmou a compilação, a análise de áudio, o upload de arquivos e os controles de prévia no Chromium. O teste de exportação completo foi bloqueado no ambiente de desenvolvimento pela chamada de interfaces de rede do Remotion (EPERM); valide `npm run smoke` no computador local antes de considerar a exportação certificada.
