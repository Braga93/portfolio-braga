// O estado da máquina, para o medidor de qps (qps-queda.mjs) e a gravação da
// queda (gravar-queda.mjs): há quantos segundos ninguém mexe no teclado nem no
// mouse, e de que processo é a janela da frente. Os dois abrem um Chrome à
// parte e precisam da máquina parada; a gravação ainda grava a tela inteira.
// Com alguém usando o PC, o número sai errado e a gravação pega a tela dessa
// pessoa (aconteceu em 2026-12-13: a gravação saiu com outro programa em tela
// cheia). Por isso os dois se recusam a rodar com a máquina em uso.
//
// Só Windows: pergunta ao sistema pelo PowerShell.
import { execFile } from 'node:child_process';

const CODIGO = `
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class Maquina {
  [StructLayout(LayoutKind.Sequential)] struct LASTINPUTINFO { public uint cbSize; public uint dwTime; }
  [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref LASTINPUTINFO p);
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  public static uint SemUso() { var i = new LASTINPUTINFO(); i.cbSize = (uint)Marshal.SizeOf(i); GetLastInputInfo(ref i); return ((uint)Environment.TickCount - i.dwTime) / 1000; }
  public static uint NaFrente() { uint pid; GetWindowThreadProcessId(GetForegroundWindow(), out pid); return pid; }
}
'@
"$([Maquina]::SemUso()) $([Maquina]::NaFrente())"
`;

// { segundosSemUso, pidNaFrente }
export function lerMaquina() {
  return new Promise((ok, erro) => {
    const codificado = Buffer.from(CODIGO, 'utf16le').toString('base64');
    execFile('powershell', ['-NoProfile', '-NonInteractive', '-EncodedCommand', codificado], { windowsHide: true }, (falha, saida) => {
      if (falha) return erro(falha);
      const [semUso, naFrente] = saida.trim().split(/\s+/).map(Number);
      return ok({ segundosSemUso: semUso, pidNaFrente: naFrente });
    });
  });
}

// Quantos segundos sem teclado nem mouse contam como máquina parada.
export const PARADA = 60;

// Sai com aviso se a máquina está em uso. FORCAR=1 passa por cima (para quem
// está na frente do PC e sabe o que vai abrir).
export async function exigirMaquinaParada(oQue) {
  if (process.env.FORCAR) return;
  const { segundosSemUso } = await lerMaquina();
  if (segundosSemUso >= PARADA) return;
  console.error(
    `A máquina está em uso (teclado ou mouse há ${segundosSemUso} s). ${oQue} abre um Chrome por cima de tudo e precisa dela parada por ${PARADA} s ou mais. Nada foi aberto. (FORCAR=1 roda assim mesmo.)`,
  );
  process.exit(2);
}

// Traz a janela de um processo para a frente e diz se ela ficou lá.
export async function trazerParaAFrente(pid) {
  await new Promise((ok) => {
    execFile('powershell', ['-NoProfile', '-NonInteractive', '-Command', `(New-Object -ComObject WScript.Shell).AppActivate(${pid}) | Out-Null`], { windowsHide: true }, ok);
  });
  return (await lerMaquina()).pidNaFrente === pid;
}
