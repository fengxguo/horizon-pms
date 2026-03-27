export type Language = "en" | "es" | "pt";

/**
 * Translation keys and their values in each supported language.
 */
const translations: Record<string, Record<Language, string>> = {
  // Navigation & main sections
  dashboard: { en: "Dashboard", es: "Panel", pt: "Painel" },
  calendar: { en: "Calendar", es: "Calendario", pt: "Calendário" },
  reservations: { en: "Reservations", es: "Reservaciones", pt: "Reservas" },
  properties: { en: "Properties", es: "Propiedades", pt: "Propriedades" },
  workOrders: { en: "Work Orders", es: "Órdenes de Trabajo", pt: "Ordens de Serviço" },
  statements: { en: "Statements", es: "Estados de Cuenta", pt: "Extratos" },
  guests: { en: "Guests", es: "Huéspedes", pt: "Hóspedes" },
  quotes: { en: "Quotes", es: "Cotizaciones", pt: "Cotações" },
  settings: { en: "Settings", es: "Configuración", pt: "Configurações" },
  reports: { en: "Reports", es: "Reportes", pt: "Relatórios" },
  users: { en: "Users", es: "Usuarios", pt: "Usuários" },
  notifications: { en: "Notifications", es: "Notificaciones", pt: "Notificações" },
  profile: { en: "Profile", es: "Perfil", pt: "Perfil" },
  logout: { en: "Logout", es: "Cerrar Sesión", pt: "Sair" },

  // Common actions
  save: { en: "Save", es: "Guardar", pt: "Salvar" },
  cancel: { en: "Cancel", es: "Cancelar", pt: "Cancelar" },
  delete: { en: "Delete", es: "Eliminar", pt: "Excluir" },
  edit: { en: "Edit", es: "Editar", pt: "Editar" },
  create: { en: "Create", es: "Crear", pt: "Criar" },
  add: { en: "Add", es: "Agregar", pt: "Adicionar" },
  search: { en: "Search", es: "Buscar", pt: "Buscar" },
  filter: { en: "Filter", es: "Filtrar", pt: "Filtrar" },
  export: { en: "Export", es: "Exportar", pt: "Exportar" },
  import: { en: "Import", es: "Importar", pt: "Importar" },
  close: { en: "Close", es: "Cerrar", pt: "Fechar" },
  confirm: { en: "Confirm", es: "Confirmar", pt: "Confirmar" },
  back: { en: "Back", es: "Volver", pt: "Voltar" },
  next: { en: "Next", es: "Siguiente", pt: "Próximo" },
  previous: { en: "Previous", es: "Anterior", pt: "Anterior" },
  submit: { en: "Submit", es: "Enviar", pt: "Enviar" },
  download: { en: "Download", es: "Descargar", pt: "Baixar" },

  // Reservation related
  checkIn: { en: "Check-in", es: "Entrada", pt: "Check-in" },
  checkOut: { en: "Check-out", es: "Salida", pt: "Check-out" },
  nights: { en: "Nights", es: "Noches", pt: "Noites" },
  guestName: { en: "Guest Name", es: "Nombre del Huésped", pt: "Nome do Hóspede" },
  status: { en: "Status", es: "Estado", pt: "Status" },
  active: { en: "Active", es: "Activa", pt: "Ativa" },
  tentative: { en: "Tentative", es: "Tentativa", pt: "Tentativa" },
  cancelled: { en: "Cancelled", es: "Cancelada", pt: "Cancelada" },
  completed: { en: "Completed", es: "Completada", pt: "Concluída" },
  accommodation: { en: "Accommodation", es: "Alojamiento", pt: "Hospedagem" },
  services: { en: "Services", es: "Servicios", pt: "Serviços" },
  taxes: { en: "Taxes", es: "Impuestos", pt: "Impostos" },
  commission: { en: "Commission", es: "Comisión", pt: "Comissão" },
  total: { en: "Total", es: "Total", pt: "Total" },
  discount: { en: "Discount", es: "Descuento", pt: "Desconto" },

  // Property related
  property: { en: "Property", es: "Propiedad", pt: "Propriedade" },
  owner: { en: "Owner", es: "Propietario", pt: "Proprietário" },
  bedrooms: { en: "Bedrooms", es: "Habitaciones", pt: "Quartos" },
  bathrooms: { en: "Bathrooms", es: "Baños", pt: "Banheiros" },
  address: { en: "Address", es: "Dirección", pt: "Endereço" },
  amenities: { en: "Amenities", es: "Amenidades", pt: "Comodidades" },
  rates: { en: "Rates", es: "Tarifas", pt: "Tarifas" },

  // Statement related
  balance: { en: "Balance", es: "Saldo", pt: "Saldo" },
  credit: { en: "Credit", es: "Crédito", pt: "Crédito" },
  debit: { en: "Debit", es: "Débito", pt: "Débito" },
  previousBalance: { en: "Previous Balance", es: "Saldo Anterior", pt: "Saldo Anterior" },
  currentBalance: { en: "Current Balance", es: "Saldo Actual", pt: "Saldo Atual" },

  // Work order related
  workOrder: { en: "Work Order", es: "Orden de Trabajo", pt: "Ordem de Serviço" },
  assignedTo: { en: "Assigned To", es: "Asignado A", pt: "Atribuído A" },
  scheduledDate: { en: "Scheduled Date", es: "Fecha Programada", pt: "Data Agendada" },
  priority: { en: "Priority", es: "Prioridad", pt: "Prioridade" },
  description: { en: "Description", es: "Descripción", pt: "Descrição" },

  // General
  loading: { en: "Loading...", es: "Cargando...", pt: "Carregando..." },
  noResults: { en: "No results found", es: "No se encontraron resultados", pt: "Nenhum resultado encontrado" },
  error: { en: "Error", es: "Error", pt: "Erro" },
  success: { en: "Success", es: "Éxito", pt: "Sucesso" },
  welcome: { en: "Welcome", es: "Bienvenido", pt: "Bem-vindo" },
  today: { en: "Today", es: "Hoy", pt: "Hoje" },
};

/**
 * Get a translated string by key and language.
 * Falls back to English if the key or language is not found.
 */
export function t(key: string, language: Language = "en"): string {
  const entry = translations[key];
  if (!entry) return key;
  return entry[language] ?? entry.en ?? key;
}

/**
 * Get a localized field from an object.
 *
 * Many models store translations as separate columns:
 *   titleEn, titleEs, titlePt
 *
 * This helper picks the right one based on the current language,
 * falling back to the English version.
 *
 * @example
 *   getLocalizedField(property, "title", "es")
 *   // returns property.titleEs ?? property.titleEn
 */
export function getLocalizedField<T extends Record<string, unknown>>(
  obj: T,
  field: string,
  language: Language = "en"
): string {
  const suffixMap: Record<Language, string> = {
    en: "En",
    es: "Es",
    pt: "Pt",
  };

  const localizedKey = `${field}${suffixMap[language]}`;
  const fallbackKey = `${field}En`;

  const value = obj[localizedKey] ?? obj[fallbackKey] ?? "";
  return String(value);
}
