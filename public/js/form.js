const field = (key, label, type = 'text', options = {}) => ({ key, label, type, ...options });
const choose = (key, label, values, options) => field(key, label, 'select', { values, ...options });
const yesNo = (key, label) => choose(key, label, ['No', 'Sí']);
const detail = (key, label, depends) => field(key, label, 'textarea', { depends, max: 600 });
const pickup = (prefix, optional = false) => [
  field(prefix + 'Nombre', 'Nombre completo', 'text', { optional }),
  field(prefix + 'Identidad', 'Número de identidad', 'identity', { optional }),
  field(prefix + 'Telefono', 'Teléfono', 'tel', { optional }),
  field(prefix + 'Parentesco', 'Parentesco', 'text', { optional }),
];

export const rules = [
  'Completa la inscripción con información actualizada y mantén disponibles los teléfonos de contacto.',
  'El participante debe respetar a sus compañeros, al personal y las instrucciones durante las actividades.',
  'Informa al equipo sobre condiciones médicas, alergias, medicamentos y cuidados especiales, así como cualquier cambio.',
  'Respeta los horarios y puntos de entrega y recogida. Solo las personas autorizadas podrán retirar al participante.',
  'Lleva ropa y calzado apropiados para la actividad deportiva y una botella de agua identificada.',
  'La Academia facilita una opción para comprar alimentación durante el campamento. La alimentación corre por cuenta de cada familia.',
  'Las fotografías y los videos se usarán en comunicaciones del campamento según la autorización otorgada.',
];

export const consent = {
  participation: 'Autorizo la participación del menor, confirmo que los datos son correctos y acepto el reglamento.',
  emergency: 'En caso de emergencia, autorizo al equipo a contactarme y, si no logra localizarme, a solicitar atención médica para el participante.',
  data: 'Autorizo el uso de los datos de inscripción, incluidos los de salud, para gestionar el campamento y atender emergencias. El equipo organizador recibe y conserva el registro y el PDF firmado.',
  photos: 'Autorizo el uso de fotos y videos del participante en comunicaciones del campamento (opcional).',
};

export const steps = [
  { title: 'Participante', intro: 'Completa los datos del jugador y de su residencia.', groups: [
    { title: 'Datos personales', fields: [
      field('jugador', 'Nombre completo del jugador', 'text', { wide: true, autocomplete: 'section-player name' }),
      field('edadJugador', 'Edad del jugador', 'number', { min: 1, limit: 99 }),
      field('nacimiento', 'Fecha de nacimiento', 'date'),
      field('identidadJugador', 'Número de identidad del jugador', 'identity'),
      field('origen', 'Ciudad de origen', 'text', { optional: true }),
    ] },
    { title: 'Residencia', fields: [
      field('colonia', 'Colonia o barrio'),
      field('municipio', 'Municipio'),
      choose('departamento', 'Departamento', ['Atlántida', 'Choluteca', 'Colón', 'Comayagua', 'Copán', 'Cortés', 'El Paraíso', 'Francisco Morazán', 'Gracias a Dios', 'Intibucá', 'Islas de la Bahía', 'La Paz', 'Lempira', 'Ocotepeque', 'Olancho', 'Santa Bárbara', 'Valle', 'Yoro']),
    ] },
    { title: 'Información deportiva', fields: [
      choose('categoria', 'Categoría', ['U-7', 'U-9', 'U-11', 'U-15', 'U-17', 'Femenina']),
      choose('posicion', 'Posición del jugador', ['Portería', 'Defensa', 'Mediocampo', 'Delantera', 'Sin posición definida']),
      choose('talla', 'Talla de uniforme', ['6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL']),
    ] },
  ] },
  { title: 'Responsable', intro: 'Indica quién firma y quién puede recoger al participante.', groups: [
    { title: 'Padre, madre o encargado', fields: [
      field('responsable', 'Nombre completo del responsable', 'text', { wide: true, autocomplete: 'section-guardian name' }),
      field('edadResponsable', 'Edad del responsable', 'number', { min: 18, limit: 120 }),
      field('identidadResponsable', 'Número de identidad del responsable', 'identity'),
      field('parentesco', 'Parentesco con el participante'),
      field('correo', 'Correo electrónico', 'email', { autocomplete: 'email' }),
      field('telefono', 'Teléfono principal', 'tel', { autocomplete: 'tel' }),
      field('emergencia', 'Teléfono alternativo para emergencias', 'tel'),
    ] },
    { title: 'Persona autorizada para recoger al participante', fields: pickup('retiro') },
    { title: 'Persona adicional (opcional)', fields: pickup('retiroExtra', true) },
  ] },
  { title: 'Salud', intro: 'Comparte la información necesaria para cuidar al participante.', groups: [
    { title: 'Información médica', fields: [
      yesNo('condicion', '¿Tiene algún padecimiento o condición médica?'),
      detail('condicionDetalle', 'Describe el padecimiento', 'condicion'),
      yesNo('alergia', '¿Tiene alguna alergia?'),
      detail('alergiaDetalle', 'Indica a qué es alérgico y qué cuidado requiere', 'alergia'),
      yesNo('medicacion', '¿Toma algún medicamento actualmente?'),
      detail('medicacionDetalle', 'Indica nombre, dosis e instrucciones', 'medicacion'),
      field('cuidados', 'Cuidados o recomendaciones especiales', 'textarea', { optional: true, max: 600 }),
    ] },
  ] },
  { title: 'Firma', intro: 'Revisa el reglamento, marca las autorizaciones y firma.', groups: [] },
];

export const sections = steps.flatMap(step => step.groups);
export const fields = sections.flatMap(group => group.fields);

export function validate(values) {
  const errors = {};
  const data = {};
  for (const f of fields) {
    const value = typeof values[f.key] === 'string' ? values[f.key].trim() : '';
    const active = !f.depends || values[f.depends] === 'Sí';
    data[f.key] = active ? value : '';
    if (!active) continue;
    if (!value) {
      if (!f.optional) errors[f.key] = 'Completa este campo.';
      continue;
    }
    if (value.length > (f.max ?? 120)) errors[f.key] = 'Acorta el texto de este campo.';
    if (f.values && !f.values.includes(value)) errors[f.key] = 'Selecciona una opción válida.';
    if (f.type === 'number' && (!/^\d+$/.test(value) || +value < f.min || +value > f.limit)) errors[f.key] = 'Ingresa una edad válida.';
    if (f.type === 'date') {
      const date = new Date(value + 'T12:00:00Z');
      const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Tegucigalpa' }).format(new Date());
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(+date) || date.toISOString().slice(0, 10) !== value || value > today || value < '1900-01-01') errors[f.key] = 'Ingresa una fecha válida.';
    }
    if (f.type === 'identity' && !/^[\p{L}\d-]{5,24}$/u.test(value)) errors[f.key] = 'Ingresa la identidad con letras, números o guiones.';
    if (f.type === 'tel' && (!/^\+?[0-9 ()-]{8,24}$/.test(value) || !/^\d{8,15}$/.test(value.replace(/\D/g, '')))) errors[f.key] = 'Ingresa un teléfono válido.';
    if (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors[f.key] = 'Ingresa un correo válido.';
  }

  const extra = fields.filter(f => f.key.startsWith('retiroExtra'));
  if (extra.some(f => data[f.key])) {
    for (const f of extra) if (!data[f.key]) errors[f.key] = 'Completa los datos de la persona adicional.';
  }
  return { data, errors };
}
