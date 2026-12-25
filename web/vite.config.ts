import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
// '차트 112종' 페이지는 ../visual/src에 있는 설치 파일의 차트를 그대로 가져다 쓴다. react는 이 폴더 것 하나만 쓴다.
export default defineConfig({ plugins: [react()], resolve: { dedupe: ["react", "react-dom"] }, server: { fs: { allow: [".."] } }, build: { chunkSizeWarningLimit: 900 } });
