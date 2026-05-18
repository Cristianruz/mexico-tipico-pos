/* =============================================================
   data.js — Catálogos del Restaurante México Típico
   Basado en menu.docx
   ============================================================= */

/* MESAS — Layout del restaurante (coordenadas en px sobre el plano) */
const TABLES = [
  // Terraza
  { id: 1,  x: 95,  y: 140, capacity: 2, zone: 'Terraza' },
  { id: 2,  x: 220, y: 140, capacity: 4, zone: 'Terraza' },
  { id: 3,  x: 95,  y: 260, capacity: 2, zone: 'Terraza' },
  { id: 4,  x: 230, y: 260, capacity: 6, zone: 'Terraza' },
  // Salón principal
  { id: 5,  x: 450, y: 140, capacity: 4, zone: 'Salón' },
  { id: 6,  x: 580, y: 140, capacity: 4, zone: 'Salón' },
  { id: 7,  x: 690, y: 140, capacity: 2, zone: 'Salón' },
  { id: 8,  x: 510, y: 260, capacity: 6, zone: 'Salón' },
  { id: 9,  x: 660, y: 260, capacity: 4, zone: 'Salón' },
  // Barra y privados
  { id: 10, x: 110, y: 430, capacity: 2, zone: 'Barra' },
  { id: 11, x: 230, y: 430, capacity: 2, zone: 'Barra' },
  { id: 12, x: 360, y: 430, capacity: 4, zone: 'Privado' },
  { id: 13, x: 510, y: 430, capacity: 4, zone: 'Privado' },
  { id: 14, x: 660, y: 430, capacity: 6, zone: 'Privado' }
];

/* MENÚ — Tomado del documento del cliente.
   Áreas de cocina: 'fria' (barra fría), 'caliente' (cocina), 'parrilla' (plancha), 'bebidas'
*/
const MENU = [
  // ━━━━━━━━━━ HUEVOS Y DESAYUNOS ━━━━━━━━━━
  { id:'h1', cat:'Huevos y Desayunos', name:'Huevos a la Mexicana',  desc:'2 a 3 piezas + 40g de verdura',         price: 95, station:'caliente', avail:true },
  { id:'h2', cat:'Huevos y Desayunos', name:'Huevos Rancheros',      desc:'2 a 3 piezas con salsa ranchera',       price: 95, station:'caliente', avail:true },
  { id:'h3', cat:'Huevos y Desayunos', name:'Huevos Divorciados',    desc:'2 a 3 piezas, salsa roja y verde',      price:105, station:'caliente', avail:true },
  { id:'h4', cat:'Huevos y Desayunos', name:'Huevos con Jamón',      desc:'2 a 3 piezas + 40g de jamón',           price: 95, station:'caliente', avail:true },
  { id:'h5', cat:'Huevos y Desayunos', name:'Huevos con Chorizo',    desc:'2 a 3 piezas + 40g de chorizo',         price: 95, station:'caliente', avail:true },
  { id:'h6', cat:'Huevos y Desayunos', name:'Omelette',              desc:'3 piezas de huevo',                     price:110, station:'caliente', avail:true },
  { id:'h7', cat:'Huevos y Desayunos', name:'Machaca',               desc:'3 huevos + 60g de carne seca',          price:110, station:'caliente', avail:true },
  { id:'h8', cat:'Huevos y Desayunos', name:'Hot Cakes (3 pzas)',    desc:'180g de masa, mantequilla y miel',      price: 90, station:'parrilla', avail:true },
  { id:'h9', cat:'Huevos y Desayunos', name:'Molletes (2 pzas)',     desc:'Bolillo, frijoles, queso, chorizo',     price: 95, station:'caliente', avail:true },
  { id:'h10',cat:'Huevos y Desayunos', name:'Pan Francés (3 pzas)',  desc:'Pan capeado con canela y azúcar',       price: 85, station:'parrilla', avail:true },
  { id:'h11',cat:'Huevos y Desayunos', name:'Coctel de Frutas',      desc:'250g de fruta mixta de temporada',      price: 75, station:'fria',     avail:true },
  { id:'h12',cat:'Huevos y Desayunos', name:'Desayuno Americano',    desc:'2 huevos, tocino y hot cakes',          price:135, station:'caliente', avail:true },

  // ━━━━━━━━━━ BURRITOS Y GORDITAS ━━━━━━━━━━
  { id:'b1', cat:'Burritos y Gorditas', name:'Burrito de Chile Relleno', desc:'90g de guiso por pieza',  price: 70, station:'caliente', avail:true },
  { id:'b2', cat:'Burritos y Gorditas', name:'Burrito de Deshebrada',    desc:'90g de guiso por pieza',  price: 70, station:'caliente', avail:true },
  { id:'b3', cat:'Burritos y Gorditas', name:'Burrito de Asado',         desc:'90g de guiso por pieza',  price: 75, station:'caliente', avail:true },
  { id:'b4', cat:'Burritos y Gorditas', name:'Burrito de Chicharrón',    desc:'90g de guiso por pieza',  price: 70, station:'caliente', avail:true },
  { id:'b5', cat:'Burritos y Gorditas', name:'Gordita de Chile Relleno', desc:'65g de guiso por pieza',  price: 55, station:'caliente', avail:true },
  { id:'b6', cat:'Burritos y Gorditas', name:'Gordita de Deshebrada',    desc:'65g de guiso por pieza',  price: 55, station:'caliente', avail:true },
  { id:'b7', cat:'Burritos y Gorditas', name:'Gordita de Asado',         desc:'65g de guiso por pieza',  price: 60, station:'caliente', avail:true },
  { id:'b8', cat:'Burritos y Gorditas', name:'Frijolitos con Queso',     desc:'80g de frijol + 20g de queso', price: 55, station:'caliente', avail:true },
  { id:'b9', cat:'Burritos y Gorditas', name:'Winnies con Chipotle',     desc:'1.5 salchichas con chipotle',  price: 65, station:'caliente', avail:true },

  // ━━━━━━━━━━ TACOS Y FRITANGAS ━━━━━━━━━━
  { id:'t1', cat:'Tacos y Fritangas', name:'Tacos de Barbacoa (4 pzas)', desc:'140g de carne, cebolla y cilantro',     price:135, station:'parrilla', avail:true },
  { id:'t2', cat:'Tacos y Fritangas', name:'Tacos de Pastor (4 pzas)',   desc:'140g de carne, cebolla y cilantro',     price:135, station:'parrilla', avail:true },
  { id:'t3', cat:'Tacos y Fritangas', name:'Tacos Tex-Mex (2 pzas)',     desc:'Carne molida, chorizo y queso fundido', price:115, station:'parrilla', avail:true },
  { id:'t4', cat:'Tacos y Fritangas', name:'Quesabirrias (3 pzas)',      desc:'120g de birria + 60g queso Chihuahua',  price:155, station:'parrilla', avail:true },
  { id:'t5', cat:'Tacos y Fritangas', name:'Sope (1 pza)',               desc:'Masa, frijoles, guiso, crema y queso',  price: 55, station:'caliente', avail:true },
  { id:'t6', cat:'Tacos y Fritangas', name:'Huarache (1 pza)',           desc:'Masa, frijoles, guiso, crema y queso',  price: 65, station:'caliente', avail:true },
  { id:'t7', cat:'Tacos y Fritangas', name:'Gorditas Rojas (3 pzas)',    desc:'Masa con chile colorado y picadillo',   price:110, station:'caliente', avail:true },
  { id:'t8', cat:'Tacos y Fritangas', name:'Papas a la Francesa',        desc:'180g de papa frita + catsup',           price: 55, station:'parrilla', avail:true },

  // ━━━━━━━━━━ PLATILLOS Y ESPECIALIDADES ━━━━━━━━━━
  { id:'p1', cat:'Platillos', name:'Enchiladas Rojas',          desc:'4 tortillas + proteína a elegir',        price:135, station:'caliente', avail:true },
  { id:'p2', cat:'Platillos', name:'Enchiladas Verdes',         desc:'4 tortillas + proteína a elegir',        price:135, station:'caliente', avail:true },
  { id:'p3', cat:'Platillos', name:'Enchiladas de Mole',        desc:'4 tortillas + proteína a elegir',        price:145, station:'caliente', avail:true },
  { id:'p4', cat:'Platillos', name:'Enchicharronadas',          desc:'4 tortillas con chicharrón en salsa',    price:135, station:'caliente', avail:true },
  { id:'p5', cat:'Platillos', name:'Milanesa',                  desc:'150g de bistec empanizado',              price:155, station:'parrilla', avail:true },
  { id:'p6', cat:'Platillos', name:'Caldo de Res',              desc:'450ml caldo, 120g carne y verduras',     price:135, station:'caliente', avail:true },
  { id:'p7', cat:'Platillos', name:'Caldo de Pollo',            desc:'450ml caldo, 120g carne y verduras',     price:125, station:'caliente', avail:true },
  { id:'p8', cat:'Platillos', name:'Flautas (4 pzas)',          desc:'Carne deshebrada, lechuga y crema',      price:125, station:'caliente', avail:true },
  { id:'p9', cat:'Platillos', name:'Ensalada de Pechuga',       desc:'120g de pollo a la plancha + verduras',  price:135, station:'fria',     avail:true },
  { id:'p10',cat:'Platillos', name:'Papa Asada Sencilla',       desc:'Papa de 300g + mantequilla',             price: 85, station:'caliente', avail:true },
  { id:'p11',cat:'Platillos', name:'Papa Asada con Carne',      desc:'Papa de 300g + 80g de carne',            price:125, station:'caliente', avail:false },
  { id:'p12',cat:'Platillos', name:'Menudo',                    desc:'500ml total, caldo y carne',             price:135, station:'caliente', avail:true },
  { id:'p13',cat:'Platillos', name:'Pozole',                    desc:'500ml total, caldo y granos',            price:135, station:'caliente', avail:true },
  { id:'p14',cat:'Platillos', name:'Hamburguesa',               desc:'150g carne, queso, pan y guarnición',    price:130, station:'parrilla', avail:true },
  { id:'p15',cat:'Platillos', name:'Dogos',                     desc:'Salchicha jumbo, queso y pan',           price:110, station:'parrilla', avail:true },

  // ━━━━━━━━━━ TORTAS ━━━━━━━━━━
  { id:'to1',cat:'Tortas',    name:'Torta de Barbacoa',         desc:'Telera + 100g de barbacoa',              price: 95, station:'caliente', avail:true },
  { id:'to2',cat:'Tortas',    name:'Torta del Chavo',           desc:'Telera, jamón, aguacate y tocino',       price: 90, station:'caliente', avail:true },
  { id:'to3',cat:'Tortas',    name:'Torta Texana',              desc:'Telera, carne asada, queso, chorizo',    price:110, station:'parrilla', avail:true },

  // ━━━━━━━━━━ BEBIDAS, JUGOS Y CAFÉS ━━━━━━━━━━
  { id:'be1',cat:'Bebidas',   name:'Jugo Bugambilia',           desc:'400ml extracción directa',               price: 60, station:'bebidas',  avail:true },
  { id:'be2',cat:'Bebidas',   name:'Jugo Magnolia',             desc:'400ml extracción directa',               price: 60, station:'bebidas',  avail:true },
  { id:'be3',cat:'Bebidas',   name:'Malteada',                  desc:'250ml leche, 2 scoops de helado',        price: 75, station:'bebidas',  avail:true },
  { id:'be4',cat:'Bebidas',   name:'Choco',                     desc:'250ml leche, 2 scoops de chocolate',     price: 70, station:'bebidas',  avail:true },
  { id:'be5',cat:'Bebidas',   name:'Café de Olla',              desc:'250ml de café tradicional',              price: 35, station:'bebidas',  avail:true },
  { id:'be6',cat:'Bebidas',   name:'Café Americano',            desc:'250ml de café americano',                price: 35, station:'bebidas',  avail:true },
  { id:'be7',cat:'Bebidas',   name:'Smoothie',                  desc:'150g fruta, 200ml base, hielo',          price: 75, station:'bebidas',  avail:true },
  { id:'be8',cat:'Bebidas',   name:'Agua Fresca',               desc:'500ml de agua preparada',                price: 45, station:'bebidas',  avail:true }
];

/* CONFIG */
const CONFIG = {
  /** Los precios del menú ya incluyen IVA; no se suma impuesto al cobrar. */
  paymentMethods: ['Efectivo', 'Tarjeta', 'Transferencia'],
  urgentMinutes: 15, // tiempo en cocina para marcar como urgente
  /** Coherente con recipes.js (carteras de huevo en inventario) */
  eggsPerCartera: 30
};

/**
 * Inventario de insumos (existencias físicas). `stock` es la cantidad en la unidad indicada.
 * `lowAtRatio` opcional: fracción del stock inicial para umbral de alarma (por defecto ~20 %).
 */
const SUPPLY_ITEMS = [
  // Carnes y Proteínas
  { id: 'sup_huevo', cat: 'Carnes y Proteínas', name: 'Huevo', unit: 'carteras', stock: 12, note: '≈360 piezas' },
  { id: 'sup_bistec', cat: 'Carnes y Proteínas', name: 'Bistec de res', unit: 'kg', stock: 8, note: '' },
  { id: 'sup_deshebrada', cat: 'Carnes y Proteínas', name: 'Carne deshebrada (res)', unit: 'kg', stock: 10, note: '' },
  { id: 'sup_pechuga', cat: 'Carnes y Proteínas', name: 'Pechuga de pollo', unit: 'kg', stock: 6, note: '' },
  { id: 'sup_caldo_res', cat: 'Carnes y Proteínas', name: 'Carne de res para caldo', unit: 'kg', stock: 5, note: '' },
  { id: 'sup_hamburguesa', cat: 'Carnes y Proteínas', name: 'Carne para hamburguesa', unit: 'kg', stock: 5, note: '≈35–40 piezas' },
  { id: 'sup_molida', cat: 'Carnes y Proteínas', name: 'Carne molida', unit: 'kg', stock: 5, note: '' },
  { id: 'sup_asada_pastor', cat: 'Carnes y Proteínas', name: 'Carne asada / Pastor', unit: 'kg', stock: 8, note: 'total combinado' },
  { id: 'sup_barbacoa', cat: 'Carnes y Proteínas', name: 'Barbacoa', unit: 'kg', stock: 6, note: '' },
  { id: 'sup_machaca', cat: 'Carnes y Proteínas', name: 'Carne seca (Machaca)', unit: 'kg', stock: 2, note: '' },
  { id: 'sup_birria', cat: 'Carnes y Proteínas', name: 'Birria de res', unit: 'kg', stock: 5, note: '' },
  { id: 'sup_chicharron', cat: 'Carnes y Proteínas', name: 'Chicharrón', unit: 'kg', stock: 3, note: '' },
  { id: 'sup_tocino', cat: 'Carnes y Proteínas', name: 'Tocino', unit: 'kg', stock: 3, note: 'tiras' },
  { id: 'sup_chorizo', cat: 'Carnes y Proteínas', name: 'Chorizo', unit: 'kg', stock: 4, note: '' },
  { id: 'sup_jamon', cat: 'Carnes y Proteínas', name: 'Jamón', unit: 'kg', stock: 4, note: '' },
  { id: 'sup_salchicha_winnie', cat: 'Carnes y Proteínas', name: 'Salchicha (Winnie)', unit: 'paq. 500g', stock: 5, note: '' },
  { id: 'sup_salchicha_jumbo', cat: 'Carnes y Proteínas', name: 'Salchicha Jumbo (Dogo)', unit: 'paq. 1kg', stock: 3, note: '' },

  // Lácteos y Grasas
  { id: 'sup_queso_chih', cat: 'Lácteos y Grasas', name: 'Queso Chihuahua/Asadero', unit: 'kg', stock: 10, note: '' },
  { id: 'sup_queso_fresco', cat: 'Lácteos y Grasas', name: 'Queso fresco', unit: 'kg', stock: 3, note: '' },
  { id: 'sup_queso_amarillo', cat: 'Lácteos y Grasas', name: 'Queso amarillo', unit: 'paquetes', stock: 2, note: 'rebanadas' },
  { id: 'sup_crema', cat: 'Lácteos y Grasas', name: 'Crema ácida', unit: 'L', stock: 5, note: '' },
  { id: 'sup_mantequilla', cat: 'Lácteos y Grasas', name: 'Mantequilla', unit: 'kg', stock: 2, note: '' },
  { id: 'sup_leche', cat: 'Lácteos y Grasas', name: 'Leche', unit: 'L', stock: 24, note: '' },
  { id: 'sup_helado', cat: 'Lácteos y Grasas', name: 'Helado (vainilla/fresa)', unit: 'botes 4L', stock: 2, note: '' },

  // Frutas, Verduras y Leguminosas
  { id: 'sup_frijol', cat: 'Frutas, Verduras y Leguminosas', name: 'Frijol bayo/negro', unit: 'kg (seco)', stock: 20, note: '' },
  { id: 'sup_arroz', cat: 'Frutas, Verduras y Leguminosas', name: 'Arroz', unit: 'kg', stock: 10, note: '' },
  { id: 'sup_papa', cat: 'Frutas, Verduras y Leguminosas', name: 'Papa blanca', unit: 'kg', stock: 20, note: '' },
  { id: 'sup_tomate', cat: 'Frutas, Verduras y Leguminosas', name: 'Tomate', unit: 'kg', stock: 15, note: '' },
  { id: 'sup_cebolla', cat: 'Frutas, Verduras y Leguminosas', name: 'Cebolla', unit: 'kg', stock: 10, note: '' },
  { id: 'sup_chile_verde', cat: 'Frutas, Verduras y Leguminosas', name: 'Chile verde (serrano/jalapeño)', unit: 'kg', stock: 5, note: '' },
  { id: 'sup_aguacate', cat: 'Frutas, Verduras y Leguminosas', name: 'Aguacate', unit: 'kg', stock: 5, note: '' },
  { id: 'sup_limon', cat: 'Frutas, Verduras y Leguminosas', name: 'Limón', unit: 'kg', stock: 4, note: '' },
  { id: 'sup_fruta_temp', cat: 'Frutas, Verduras y Leguminosas', name: 'Fruta de temporada (papaya/melón/sandía)', unit: 'piezas', stock: 12, note: '4 piezas de cada tipo' },
  { id: 'sup_fruta_cong', cat: 'Frutas, Verduras y Leguminosas', name: 'Fruta congelada (smoothies)', unit: 'kg', stock: 5, note: '' },
  { id: 'sup_lechuga', cat: 'Frutas, Verduras y Leguminosas', name: 'Mezcla de lechugas', unit: 'kg', stock: 5, note: '' },
  { id: 'sup_cilantro', cat: 'Frutas, Verduras y Leguminosas', name: 'Cilantro', unit: 'manojos', stock: 5, note: 'manojos grandes' },

  // Panadería y Tortillería
  { id: 'sup_tortilla_maiz', cat: 'Panadería y Tortillería', name: 'Tortilla de maíz', unit: 'kg', stock: 15, note: '' },
  { id: 'sup_masa_maiz', cat: 'Panadería y Tortillería', name: 'Masa de maíz fresca', unit: 'kg', stock: 10, note: '' },
  { id: 'sup_tortilla_harina', cat: 'Panadería y Tortillería', name: 'Tortilla de harina', unit: 'paquetes', stock: 10, note: '12–15 pzas c/u' },
  { id: 'sup_bolillo', cat: 'Panadería y Tortillería', name: 'Bolillo / Telera', unit: 'piezas', stock: 50, note: 'compra diaria sugerida' },
  { id: 'sup_pan_hamb_hotdog', cat: 'Panadería y Tortillería', name: 'Pan hamburguesa / hot dog', unit: 'paquetes', stock: 8, note: '4 paq. c/u tipo' },
  { id: 'sup_pan_caja', cat: 'Panadería y Tortillería', name: 'Pan de caja', unit: 'paquetes', stock: 6, note: '' },

  // Abarrotes y Despensa
  { id: 'sup_aceite', cat: 'Abarrotes y Despensa', name: 'Aceite vegetal', unit: 'bidones 20L', stock: 2, note: '' },
  { id: 'sup_azucar', cat: 'Abarrotes y Despensa', name: 'Azúcar', unit: 'kg', stock: 10, note: '' },
  { id: 'sup_harina_hotcakes', cat: 'Abarrotes y Despensa', name: 'Harina preparada (hot cakes)', unit: 'kg', stock: 5, note: '' },
  { id: 'sup_cafe', cat: 'Abarrotes y Despensa', name: 'Café (grano o molido)', unit: 'kg', stock: 5, note: '' },
  { id: 'sup_miel_lechera', cat: 'Abarrotes y Despensa', name: 'Miel / Lechera', unit: 'botellas', stock: 8, note: '4+4 botellas c/u' },
  { id: 'sup_catsup', cat: 'Abarrotes y Despensa', name: 'Catsup', unit: 'caja', stock: 1, note: 'sobres o galón' },
  { id: 'sup_maiz_pozolero', cat: 'Abarrotes y Despensa', name: 'Maíz pozolero', unit: 'kg', stock: 5, note: '' },
  { id: 'sup_canela', cat: 'Abarrotes y Despensa', name: 'Canela', unit: 'kg', stock: 0.25, note: '250g' },
  { id: 'sup_chile_seco', cat: 'Abarrotes y Despensa', name: 'Chile colorado / secos', unit: 'kg', stock: 2, note: '' },
  { id: 'sup_sal', cat: 'Abarrotes y Despensa', name: 'Sal de grano', unit: 'kg', stock: 5, note: '' },

  // Líquidos y Bebidas
  { id: 'sup_agua_garrafon', cat: 'Líquidos y Bebidas', name: 'Agua purificada', unit: 'garrafones 20L', stock: 5, note: '' },
  { id: 'sup_concentrados_af', cat: 'Líquidos y Bebidas', name: 'Concentrados (agua fresca)', unit: 'L', stock: 8, note: '' },
  { id: 'sup_hielo', cat: 'Líquidos y Bebidas', name: 'Hielo', unit: 'bolsas 5kg', stock: 4, note: 'según consumo diario' }
];

/** Mapa rápido id → definición de insumo */
const SUPPLY_BY_ID = Object.fromEntries(SUPPLY_ITEMS.map(s => [s.id, s]));

/** Valores iniciales y umbral de alarma por insumo (persistido en Mongo) */
const INVENTORY_TEMPLATE = Object.fromEntries(
  SUPPLY_ITEMS.map(s => {
    const lowAt = Math.min(s.stock, Math.max(0.01, Math.round(s.stock * 0.2 * 100) / 100));
    return [s.id, { stock: s.stock, lowAt }];
  })
);
