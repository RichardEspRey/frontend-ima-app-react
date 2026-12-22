// Pone el modo claro u oscuro antes del primer pintado, para que la ventana no
// parpadee en blanco. Va en un archivo aparte porque la política de seguridad del
// build no permite código incrustado en index.html.
try {
  const modo = localStorage.getItem("ima-tema") || "light";
  const oscuro = modo === "dark" || (modo === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.setAttribute("data-theme", oscuro ? "dark" : "light");
} catch {
  document.documentElement.setAttribute("data-theme", "light");
}
