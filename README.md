# Álgebra de Áreas — Productos Notables Visuales

Aplicación interactiva diseñada para visualizar geométrica y algebraicamente el cálculo de áreas sombreadas en rectángulos subdivididos y productos notables (incluyendo ejercicios clásicos tipo PAES).

## Características principales

- **Configuración libre de lados y cortes**:
  - **Modo Suma de tramos**: Construye lados como un rectángulo simple (`x · b`) o sumando tramos (`x + b`, `x + a`, etc.).
  - **Modo Total con corte (Resta)**: Define la medida total de un segmento (ej. `x`) e indica el valor del corte (`b`), deduciendo automáticamente el tramo restante (`x - b`) y mostrando gráficamente la relación entre letras y números.
- **Pintar y quitar áreas con un clic**: Haz clic o arrastra sobre cualquier región del rectángulo para agregarla al área sombreada o dejarla sin pintar (borde punteado).
- **Doble método de resolución paso a paso**:
  1. **Por Suma**: Suma cada pedacito pintado individualmente y reduce términos semejantes.
  2. **Por Resta**: Calcula el área del rectángulo completo y le resta la suma de los pedacitos sobrantes (con alerta explícita de cambio de signos al restar paréntesis).
- **Estilos visuales para clases**: Colores algebraicos, estilo clásico prueba PAES y rayado/achurado de pizarra, además de **Modo Pregunta** para ocultar el desarrollo mientras participan los estudiantes.

## Desarrollo local

```bash
npm install
npm run dev
```
