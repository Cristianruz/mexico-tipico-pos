/* =============================================================
   recipes.js — Consumo de insumos por platillo (unidades = inventario)
   Cantidades en kg, L, carteras de huevo, piezas, paquetes, etc.
   según el catálogo en data.js / pos_inventory.
   ============================================================= */

/** Piezas de huevo → stock en carteras (CONFIG.eggsPerCartera en data.js) */
function carterasHuevo(piezas) {
  const n = typeof CONFIG !== 'undefined' && CONFIG.eggsPerCartera ? CONFIG.eggsPerCartera : 30;
  return piezas / n;
}

/** Guiso de la casa ~60 g: reparto tomate / cebolla / chile verde */
const GUISO_CASA = [
  { id: 'sup_tomate', qty: 0.025 },
  { id: 'sup_cebolla', qty: 0.02 },
  { id: 'sup_chile_verde', qty: 0.015 }
];

/** Base huevos (frijoles cocidos + guiso) para platillos de la sección huevos */
const BASE_HUEVO_PLATO = [
  { id: 'sup_frijol', qty: 0.1 },
  ...GUISO_CASA
];

/**
 * Recetas por menuId. `qty` es consumo por 1 porción del menú.
 */
const MENU_RECIPES = {
  // ━━━ Huevos y Desayunos ━━━
  h1: [
    ...BASE_HUEVO_PLATO,
    { id: 'sup_huevo', qty: carterasHuevo(2.5) },
    { id: 'sup_tomate', qty: 0.04 }
  ],
  h2: [
    ...BASE_HUEVO_PLATO,
    { id: 'sup_huevo', qty: carterasHuevo(2.5) },
    { id: 'sup_tomate', qty: 0.05 }
  ],
  h3: [
    ...BASE_HUEVO_PLATO,
    { id: 'sup_huevo', qty: carterasHuevo(2.5) },
    { id: 'sup_tomate', qty: 0.03 },
    { id: 'sup_chile_verde', qty: 0.02 }
  ],
  h4: [
    ...BASE_HUEVO_PLATO,
    { id: 'sup_huevo', qty: carterasHuevo(2.5) },
    { id: 'sup_jamon', qty: 0.04 }
  ],
  h5: [
    ...BASE_HUEVO_PLATO,
    { id: 'sup_huevo', qty: carterasHuevo(2.5) },
    { id: 'sup_chorizo', qty: 0.04 }
  ],
  h6: [
    ...BASE_HUEVO_PLATO,
    { id: 'sup_huevo', qty: carterasHuevo(3) }
  ],
  h7: [
    ...BASE_HUEVO_PLATO,
    { id: 'sup_huevo', qty: carterasHuevo(3) },
    { id: 'sup_machaca', qty: 0.06 }
  ],
  h8: [
    { id: 'sup_harina_hotcakes', qty: 0.18 },
    { id: 'sup_mantequilla', qty: 0.015 },
    { id: 'sup_miel_lechera', qty: 0.04 }
  ],
  h9: [
    { id: 'sup_bolillo', qty: 1 },
    { id: 'sup_frijol', qty: 0.08 },
    { id: 'sup_queso_chih', qty: 0.06 },
    { id: 'sup_chorizo', qty: 0.03 }
  ],
  h10: [
    { id: 'sup_pan_caja', qty: 0.22 },
    { id: 'sup_huevo', qty: carterasHuevo(1) },
    { id: 'sup_canela', qty: 0.002 },
    { id: 'sup_azucar', qty: 0.025 }
  ],
  h11: [
    { id: 'sup_fruta_temp', qty: 0.45 }
  ],
  h12: [
    { id: 'sup_huevo', qty: carterasHuevo(2) },
    { id: 'sup_tocino', qty: 0.03 },
    { id: 'sup_harina_hotcakes', qty: 0.12 },
    { id: 'sup_mantequilla', qty: 0.01 },
    { id: 'sup_miel_lechera', qty: 0.03 },
    { id: 'sup_frijol', qty: 0.06 },
    ...GUISO_CASA
  ],

  // ━━━ Burritos y Gorditas ━━━
  b1: [
    { id: 'sup_tortilla_harina', qty: 0.07 },
    { id: 'sup_queso_chih', qty: 0.045 },
    { id: 'sup_chile_verde', qty: 0.045 }
  ],
  b2: [
    { id: 'sup_tortilla_harina', qty: 0.07 },
    { id: 'sup_deshebrada', qty: 0.09 }
  ],
  b3: [
    { id: 'sup_tortilla_harina', qty: 0.07 },
    { id: 'sup_asada_pastor', qty: 0.09 }
  ],
  b4: [
    { id: 'sup_tortilla_harina', qty: 0.07 },
    { id: 'sup_chicharron', qty: 0.09 }
  ],
  b5: [
    { id: 'sup_masa_maiz', qty: 0.065 },
    { id: 'sup_queso_chih', qty: 0.032 },
    { id: 'sup_chile_verde', qty: 0.033 }
  ],
  b6: [
    { id: 'sup_masa_maiz', qty: 0.065 },
    { id: 'sup_deshebrada', qty: 0.065 }
  ],
  b7: [
    { id: 'sup_masa_maiz', qty: 0.065 },
    { id: 'sup_asada_pastor', qty: 0.065 }
  ],
  b8: [
    { id: 'sup_frijol', qty: 0.08 },
    { id: 'sup_queso_fresco', qty: 0.02 }
  ],
  b9: [
    { id: 'sup_salchicha_winnie', qty: 0.15 },
    { id: 'sup_tortilla_harina', qty: 0.04 },
    { id: 'sup_chile_seco', qty: 0.01 }
  ],

  // ━━━ Tacos y Fritangas ━━━
  t1: [
    { id: 'sup_barbacoa', qty: 0.14 },
    { id: 'sup_cebolla', qty: 0.02 },
    { id: 'sup_cilantro', qty: 0.02 },
    { id: 'sup_tortilla_maiz', qty: 0.05 }
  ],
  t2: [
    { id: 'sup_asada_pastor', qty: 0.14 },
    { id: 'sup_cebolla', qty: 0.02 },
    { id: 'sup_cilantro', qty: 0.02 },
    { id: 'sup_tortilla_maiz', qty: 0.05 }
  ],
  t3: [
    { id: 'sup_molida', qty: 0.07 },
    { id: 'sup_chorizo', qty: 0.03 },
    { id: 'sup_queso_chih', qty: 0.04 },
    { id: 'sup_tortilla_harina', qty: 0.06 }
  ],
  t4: [
    { id: 'sup_birria', qty: 0.12 },
    { id: 'sup_queso_chih', qty: 0.06 },
    { id: 'sup_tortilla_maiz', qty: 0.04 }
  ],
  t5: [
    { id: 'sup_masa_maiz', qty: 0.1 },
    { id: 'sup_frijol', qty: 0.04 },
    { id: 'sup_deshebrada', qty: 0.06 },
    { id: 'sup_crema', qty: 0.01 },
    { id: 'sup_queso_chih', qty: 0.01 }
  ],
  t6: [
    { id: 'sup_masa_maiz', qty: 0.12 },
    { id: 'sup_frijol', qty: 0.04 },
    { id: 'sup_deshebrada', qty: 0.06 },
    { id: 'sup_crema', qty: 0.012 },
    { id: 'sup_queso_chih', qty: 0.008 }
  ],
  t7: [
    { id: 'sup_masa_maiz', qty: 0.15 },
    { id: 'sup_chile_seco', qty: 0.02 },
    { id: 'sup_molida', qty: 0.12 }
  ],
  t8: [
    { id: 'sup_papa', qty: 0.18 },
    { id: 'sup_aceite', qty: 0.4 / 20 },
    { id: 'sup_catsup', qty: 0.02 }
  ],

  // ━━━ Platillos ━━━
  p1: [
    { id: 'sup_tortilla_maiz', qty: 0.08 },
    { id: 'sup_pechuga', qty: 0.12 },
    { id: 'sup_tomate', qty: 0.1 },
    { id: 'sup_chile_seco', qty: 0.02 },
    { id: 'sup_arroz', qty: 0.1 },
    { id: 'sup_frijol', qty: 0.08 }
  ],
  p2: [
    { id: 'sup_tortilla_maiz', qty: 0.08 },
    { id: 'sup_pechuga', qty: 0.12 },
    { id: 'sup_chile_verde', qty: 0.1 },
    { id: 'sup_tomate', qty: 0.05 },
    { id: 'sup_arroz', qty: 0.1 },
    { id: 'sup_frijol', qty: 0.08 }
  ],
  p3: [
    { id: 'sup_tortilla_maiz', qty: 0.08 },
    { id: 'sup_pechuga', qty: 0.12 },
    { id: 'sup_chile_seco', qty: 0.06 },
    { id: 'sup_cafe', qty: 0.015 },
    { id: 'sup_arroz', qty: 0.1 },
    { id: 'sup_frijol', qty: 0.08 }
  ],
  p4: [
    { id: 'sup_tortilla_maiz', qty: 0.08 },
    { id: 'sup_chicharron', qty: 0.12 },
    { id: 'sup_tomate', qty: 0.1 },
    { id: 'sup_arroz', qty: 0.1 },
    { id: 'sup_frijol', qty: 0.08 }
  ],
  p5: [
    { id: 'sup_bistec', qty: 0.15 },
    { id: 'sup_huevo', qty: carterasHuevo(1) },
    { id: 'sup_pan_caja', qty: 0.05 },
    { id: 'sup_aceite', qty: 0.15 / 20 },
    { id: 'sup_arroz', qty: 0.1 },
    { id: 'sup_frijol', qty: 0.08 }
  ],
  p6: [
    { id: 'sup_caldo_res', qty: 0.12 },
    { id: 'sup_papa', qty: 0.04 },
    { id: 'sup_tomate', qty: 0.03 },
    { id: 'sup_cebolla', qty: 0.03 },
    { id: 'sup_chile_verde', qty: 0.02 },
    { id: 'sup_agua_garrafon', qty: 0.45 / 20 }
  ],
  p7: [
    { id: 'sup_pechuga', qty: 0.12 },
    { id: 'sup_papa', qty: 0.04 },
    { id: 'sup_tomate', qty: 0.03 },
    { id: 'sup_cebolla', qty: 0.03 },
    { id: 'sup_limon', qty: 0.02 },
    { id: 'sup_agua_garrafon', qty: 0.45 / 20 }
  ],
  p8: [
    { id: 'sup_tortilla_maiz', qty: 0.06 },
    { id: 'sup_deshebrada', qty: 0.1 },
    { id: 'sup_lechuga', qty: 0.04 },
    { id: 'sup_crema', qty: 0.03 },
    { id: 'sup_arroz', qty: 0.1 },
    { id: 'sup_frijol', qty: 0.08 }
  ],
  p9: [
    { id: 'sup_pechuga', qty: 0.12 },
    { id: 'sup_lechuga', qty: 0.2 },
    { id: 'sup_tomate', qty: 0.04 },
    { id: 'sup_arroz', qty: 0.1 },
    { id: 'sup_frijol', qty: 0.08 }
  ],
  p10: [
    { id: 'sup_papa', qty: 0.3 },
    { id: 'sup_mantequilla', qty: 0.03 },
    { id: 'sup_arroz', qty: 0.1 },
    { id: 'sup_frijol', qty: 0.08 }
  ],
  p11: [
    { id: 'sup_papa', qty: 0.3 },
    { id: 'sup_mantequilla', qty: 0.03 },
    { id: 'sup_asada_pastor', qty: 0.08 },
    { id: 'sup_arroz', qty: 0.1 },
    { id: 'sup_frijol', qty: 0.08 }
  ],
  p12: [
    { id: 'sup_caldo_res', qty: 0.15 },
    { id: 'sup_maiz_pozolero', qty: 0.08 },
    { id: 'sup_chile_seco', qty: 0.02 },
    { id: 'sup_agua_garrafon', qty: 0.35 / 20 }
  ],
  p13: [
    { id: 'sup_maiz_pozolero', qty: 0.15 },
    { id: 'sup_pechuga', qty: 0.08 },
    { id: 'sup_chile_seco', qty: 0.03 },
    { id: 'sup_agua_garrafon', qty: 0.35 / 20 }
  ],
  p14: [
    { id: 'sup_hamburguesa', qty: 0.15 },
    { id: 'sup_queso_amarillo', qty: 0.02 },
    { id: 'sup_pan_hamb_hotdog', qty: 0.06 },
    { id: 'sup_arroz', qty: 0.1 },
    { id: 'sup_frijol', qty: 0.08 }
  ],
  p15: [
    { id: 'sup_salchicha_jumbo', qty: 0.12 },
    { id: 'sup_queso_amarillo', qty: 0.02 },
    { id: 'sup_pan_hamb_hotdog', qty: 0.08 },
    { id: 'sup_arroz', qty: 0.1 },
    { id: 'sup_frijol', qty: 0.08 }
  ],

  // ━━━ Tortas ━━━
  to1: [
    { id: 'sup_bolillo', qty: 1 },
    { id: 'sup_barbacoa', qty: 0.1 }
  ],
  to2: [
    { id: 'sup_bolillo', qty: 1 },
    { id: 'sup_jamon', qty: 0.05 },
    { id: 'sup_aguacate', qty: 0.04 },
    { id: 'sup_tocino', qty: 0.02 }
  ],
  to3: [
    { id: 'sup_bolillo', qty: 1 },
    { id: 'sup_asada_pastor', qty: 0.1 },
    { id: 'sup_queso_chih', qty: 0.04 },
    { id: 'sup_chorizo', qty: 0.04 },
    { id: 'sup_aguacate', qty: 0.04 }
  ],

  // ━━━ Bebidas ━━━
  be1: [
    { id: 'sup_fruta_temp', qty: 0.5 },
    { id: 'sup_azucar', qty: 0.02 },
    { id: 'sup_hielo', qty: 0.12 }
  ],
  be2: [
    { id: 'sup_fruta_temp', qty: 0.5 },
    { id: 'sup_azucar', qty: 0.02 },
    { id: 'sup_hielo', qty: 0.12 }
  ],
  be3: [
    { id: 'sup_leche', qty: 0.25 },
    { id: 'sup_helado', qty: 0.1 },
    { id: 'sup_azucar', qty: 0.025 }
  ],
  be4: [
    { id: 'sup_leche', qty: 0.25 },
    { id: 'sup_helado', qty: 0.1 },
    { id: 'sup_azucar', qty: 0.02 }
  ],
  be5: [
    { id: 'sup_agua_garrafon', qty: 0.25 / 20 },
    { id: 'sup_cafe', qty: 0.018 }
  ],
  be6: [
    { id: 'sup_agua_garrafon', qty: 0.25 / 20 },
    { id: 'sup_cafe', qty: 0.016 }
  ],
  be7: [
    { id: 'sup_fruta_cong', qty: 0.15 },
    { id: 'sup_leche', qty: 0.2 },
    { id: 'sup_hielo', qty: 0.1 },
    { id: 'sup_azucar', qty: 0.015 }
  ],
  be8: [
    { id: 'sup_concentrados_af', qty: 0.05 },
    { id: 'sup_agua_garrafon', qty: 0.5 / 20 },
    { id: 'sup_azucar', qty: 0.04 }
  ]
};
