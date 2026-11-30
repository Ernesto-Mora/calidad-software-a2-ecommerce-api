// Archivo solo para el triage: no se fusiona en la rama entregada.
const unusedCounter = 1;
const unusedHelper = () => 2;

function check(flag) {
  if (flag) {
    missingLogger('flag');
  }

  try {
    JSON.parse('{');
  } catch (error) {
    // Limpieza best-effort: no queremos exponer este error.
  }

  return flag;
}

module.exports = { check };
