import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';

export type Idioma = 'pt-BR' | 'pt-PT' | 'en' | 'es' | 'fr' | 'de';
export const IDIOMAS: { id: Idioma; nome: string; pais: string }[] = [
  { id: 'pt-BR', nome: 'Português', pais: 'br' },
  { id: 'pt-PT', nome: 'Português', pais: 'pt' },
  { id: 'en', nome: 'English', pais: 'us' },
  { id: 'es', nome: 'Español', pais: 'es' },
  { id: 'fr', nome: 'Français', pais: 'fr' },
  { id: 'de', nome: 'Deutsch', pais: 'de' },
];

type Dic = Record<string, string>;
const ptBR: Dic = {
  buscar: 'Encontre seu produto', menu: 'Menu', fechar: 'Fechar', compartilhar: 'Compartilhar', instagram: 'Instagram',
  acessibilidade: 'Acessibilidade', tamanhoTexto: 'Tamanho do texto', aparencia: 'Aparência', claro: 'Claro', escuro: 'Escuro', idioma: 'Idioma',
  cardapio: 'Cardápio', reservas: 'Reservas', delivery: 'Delivery', infoWhats: 'Informações via WhatsApp', endereco: 'Endereço', localizacao: 'Localização', horarios: 'Horários',
  d0: 'Segunda', d1: 'Terça', d2: 'Quarta', d3: 'Quinta', d4: 'Sexta', d5: 'Sábado', d6: 'Domingo',
  linkCopiado: 'Link copiado!', nenhum: 'Nenhum produto encontrado.', resultados: 'Resultados',
  mesa: 'Mesa', de: 'de', comanda: 'Comanda', adicionar: 'Adicionar', preparo: 'Em preparo', verPedidos: 'Ver pedidos', vagas: 'Você pode pedir mais {n} itens do rodízio', vaga1: "Você pode pedir mais 1 item do rodízio", confTitulo: "Enviar pedido?", confTexto: "Tem certeza que deseja enviar este pedido para a cozinha?", repetir: "Repetir pedido", verPedido: "Ver pedido", repTitulo: "Repetir este pedido?", repTexto: "Os mesmos itens serão enviados novamente para a cozinha.", sim: "Sim, enviar", voltar: "Voltar", stNovo: "Enviado à cozinha", stPreparo: "Em preparo", stIndo: "Indo até você", stCancelado: "Cancelado", cheio: 'Tudo em preparo: assim que um item sair, você pode pedir outro', limiteLeva: 'Você pode pedir mais {n} item(ns) do rodízio agora.',
  incluso: 'Incluso no rodízio', enviar: 'Enviar pedido', enviando: 'Enviando…', item: 'item', itens: 'itens',
  rodizioInfo: 'por pessoa · até 4 itens por pessoa em preparo ao mesmo tempo; cada item que sai libera outro. Tudo abaixo está incluso.',
  pedidosConta: 'Pedidos e conta', maxPessoa: '{nome}: no máximo {n} por pessoa.',
};
const pt = (o: Dic): Dic => ({ ...ptBR, ...o });
const DIC: Record<Idioma, Dic> = {
  'pt-BR': ptBR,
  'pt-PT': pt({ comanda: 'Comanda', adicionar: 'Adicionar', verPedidos: 'Ver pedidos', preparo: 'Em preparação', vagas: 'Pode pedir mais {n} itens do rodízio', vaga1: "Pode pedir mais 1 item do rodízio", confTitulo: "Enviar pedido?", confTexto: "Tem a certeza de que quer enviar este pedido para a cozinha?", repetir: "Repetir pedido", verPedido: "Ver pedido", repTitulo: "Repetir este pedido?", repTexto: "Os mesmos itens serão enviados novamente para a cozinha.", sim: "Sim, enviar", voltar: "Voltar", stNovo: "Enviado para a cozinha", stPreparo: "Em preparação", stIndo: "A caminho", stCancelado: "Cancelado", cheio: 'Tudo em preparação: assim que um item sair, pode pedir outro', limiteLeva: 'Pode pedir mais {n} item(ns) do rodízio agora.', cardapio: 'Menu', localizacao: 'Localização', delivery: 'Entrega ao domicílio', infoWhats: 'Informações via WhatsApp', enviar: 'Enviar pedido', mesa: 'Mesa', linkCopiado: 'Ligação copiada!', compartilhar: 'Partilhar', aparencia: 'Aspeto', rodizioInfo: 'por pessoa · até 4 itens por pessoa em preparação em simultâneo; cada item que sai liberta outro. Tudo abaixo está incluído.', incluso: 'Incluído no rodízio',  }),
  en: {
    buscar: 'Find your product', menu: 'Menu', fechar: 'Close', compartilhar: 'Share', instagram: 'Instagram',
    acessibilidade: 'Accessibility', tamanhoTexto: 'Text size', aparencia: 'Appearance', claro: 'Light', escuro: 'Dark', idioma: 'Language',
    cardapio: 'Menu', reservas: 'Reservations', delivery: 'Delivery', infoWhats: 'Information via WhatsApp', endereco: 'Address', localizacao: 'Location', horarios: 'Opening hours',
    d0: 'Monday', d1: 'Tuesday', d2: 'Wednesday', d3: 'Thursday', d4: 'Friday', d5: 'Saturday', d6: 'Sunday',
    linkCopiado: 'Link copied!', nenhum: 'No products found.', resultados: 'Results',
    mesa: 'Table', de: 'of', comanda: 'Tab', adicionar: 'Add', verPedidos: 'View orders', preparo: 'In preparation', vagas: 'You can order {n} more rodizio items', vaga1: "You can order 1 more rodizio item", confTitulo: "Send order?", confTexto: "Are you sure you want to send this order to the kitchen?", repetir: "Repeat order", verPedido: "View order", repTitulo: "Repeat this order?", repTexto: "The same items will be sent to the kitchen again.", sim: "Yes, send", voltar: "Back", stNovo: "Sent to the kitchen", stPreparo: "In preparation", stIndo: "On its way to you", stCancelado: "Canceled", cheio: 'All in preparation: as soon as one comes out, you can order another', limiteLeva: 'You can order {n} more rodizio item(s) right now.',
    incluso: 'Included in the buffet', enviar: 'Send order', enviando: 'Sending…', item: 'item', itens: 'items',
    rodizioInfo: 'per person · up to 4 items per person in preparation at a time; each item that comes out frees up another. Everything below is included.',
    pedidosConta: 'Orders and bill', maxPessoa: '{nome}: at most {n} per person.',
  },
  es: {
    buscar: 'Encuentra tu producto', menu: 'Menú', fechar: 'Cerrar', compartilhar: 'Compartir', instagram: 'Instagram',
    acessibilidade: 'Accesibilidad', tamanhoTexto: 'Tamaño del texto', aparencia: 'Apariencia', claro: 'Claro', escuro: 'Oscuro', idioma: 'Idioma',
    cardapio: 'Carta', reservas: 'Reservas', delivery: 'Delivery', infoWhats: 'Información por WhatsApp', endereco: 'Dirección', localizacao: 'Ubicación', horarios: 'Horarios',
    d0: 'Lunes', d1: 'Martes', d2: 'Miércoles', d3: 'Jueves', d4: 'Viernes', d5: 'Sábado', d6: 'Domingo',
    linkCopiado: '¡Enlace copiado!', nenhum: 'No se encontraron productos.', resultados: 'Resultados',
    mesa: 'Mesa', de: 'de', comanda: 'Comanda', adicionar: 'Añadir', preparo: 'En preparación', verPedidos: 'Ver pedidos', vagas: 'Puedes pedir {n} artículos más del rodizio', vaga1: "Puedes pedir 1 artículo más del rodizio", confTitulo: "¿Enviar pedido?", confTexto: "¿Seguro que quieres enviar este pedido a la cocina?", repetir: "Repetir pedido", verPedido: "Ver pedido", repTitulo: "¿Repetir este pedido?", repTexto: "Los mismos artículos se enviarán de nuevo a la cocina.", sim: "Sí, enviar", voltar: "Volver", stNovo: "Enviado a la cocina", stPreparo: "En preparación", stIndo: "En camino hacia ti", stCancelado: "Cancelado", cheio: 'Todo en preparación: cuando salga uno, podrás pedir otro', limiteLeva: 'Puedes pedir {n} artículo(s) más del rodizio ahora.',
    incluso: 'Incluido en el rodizio', enviar: 'Enviar pedido', enviando: 'Enviando…', item: 'artículo', itens: 'artículos',
    rodizioInfo: 'por persona · hasta 4 artículos por persona en preparación a la vez; cada uno que sale libera otro. Todo lo de abajo está incluido.',
    pedidosConta: 'Pedidos y cuenta', maxPessoa: '{nome}: máximo {n} por persona.',
  },
  fr: {
    buscar: 'Trouvez votre produit', menu: 'Menu', fechar: 'Fermer', compartilhar: 'Partager', instagram: 'Instagram',
    acessibilidade: 'Accessibilité', tamanhoTexto: 'Taille du texte', aparencia: 'Apparence', claro: 'Clair', escuro: 'Sombre', idioma: 'Langue',
    cardapio: 'Carte', reservas: 'Réservations', delivery: 'Livraison', infoWhats: 'Informations via WhatsApp', endereco: 'Adresse', localizacao: 'Localisation', horarios: 'Horaires',
    d0: 'Lundi', d1: 'Mardi', d2: 'Mercredi', d3: 'Jeudi', d4: 'Vendredi', d5: 'Samedi', d6: 'Dimanche',
    linkCopiado: 'Lien copié !', nenhum: 'Aucun produit trouvé.', resultados: 'Résultats',
    mesa: 'Table', de: 'sur', comanda: 'Note', adicionar: 'Ajouter', verPedidos: 'Voir les commandes', preparo: 'En préparation', vagas: 'Vous pouvez commander {n} articles de plus du rodizio', vaga1: "Vous pouvez commander 1 article de plus du rodizio", confTitulo: "Envoyer la commande ?", confTexto: "Voulez-vous vraiment envoyer cette commande en cuisine ?", repetir: "Répéter la commande", verPedido: "Voir la commande", repTitulo: "Répéter cette commande ?", repTexto: "Les mêmes articles seront renvoyés en cuisine.", sim: "Oui, envoyer", voltar: "Retour", stNovo: "Envoyée en cuisine", stPreparo: "En préparation", stIndo: "En route vers vous", stCancelado: "Annulée", cheio: 'Tout est en préparation : dès qu’un article sort, vous pourrez en commander un autre', limiteLeva: 'Vous pouvez encore commander {n} article(s) du rodizio.',
    incluso: 'Inclus dans le rodizio', enviar: 'Envoyer la commande', enviando: 'Envoi…', item: 'article', itens: 'articles',
    rodizioInfo: 'par personne · jusqu’à 4 articles par personne en préparation à la fois ; chaque article sorti en libère un autre. Tout ce qui suit est inclus.',
    pedidosConta: 'Commandes et addition', maxPessoa: '{nome} : maximum {n} par personne.',
  },
  de: {
    buscar: 'Finde dein Produkt', menu: 'Menü', fechar: 'Schließen', compartilhar: 'Teilen', instagram: 'Instagram',
    acessibilidade: 'Barrierefreiheit', tamanhoTexto: 'Textgröße', aparencia: 'Darstellung', claro: 'Hell', escuro: 'Dunkel', idioma: 'Sprache',
    cardapio: 'Speisekarte', reservas: 'Reservierungen', delivery: 'Lieferung', infoWhats: 'Informationen per WhatsApp', endereco: 'Adresse', localizacao: 'Standort', horarios: 'Öffnungszeiten',
    d0: 'Montag', d1: 'Dienstag', d2: 'Mittwoch', d3: 'Donnerstag', d4: 'Freitag', d5: 'Samstag', d6: 'Sonntag',
    linkCopiado: 'Link kopiert!', nenhum: 'Kein Produkt gefunden.', resultados: 'Ergebnisse',
    mesa: 'Tisch', de: 'von', comanda: 'Beleg', adicionar: 'Hinzufügen', verPedidos: 'Bestellungen ansehen', preparo: 'In Zubereitung', vagas: 'Du kannst noch {n} Rodizio-Artikel bestellen', vaga1: "Du kannst noch 1 Rodizio-Artikel bestellen", confTitulo: "Bestellung senden?", confTexto: "Möchtest du diese Bestellung wirklich an die Küche senden?", repetir: "Bestellung wiederholen", verPedido: "Bestellung ansehen", repTitulo: "Bestellung wiederholen?", repTexto: "Die gleichen Artikel werden erneut an die Küche gesendet.", sim: "Ja, senden", voltar: "Zurück", stNovo: "An die Küche gesendet", stPreparo: "In Zubereitung", stIndo: "Auf dem Weg zu dir", stCancelado: "Storniert", cheio: 'Alles in Zubereitung: sobald etwas fertig ist, kannst du nachbestellen', limiteLeva: 'Du kannst jetzt noch {n} Rodizio-Artikel bestellen.',
    incluso: 'Im Rodizio enthalten', enviar: 'Bestellung senden', enviando: 'Wird gesendet…', item: 'Artikel', itens: 'Artikel',
    rodizioInfo: 'pro Person · bis zu 4 Artikel pro Person gleichzeitig in Zubereitung; jeder fertige Artikel gibt einen frei. Alles unten ist enthalten.',
    pedidosConta: 'Bestellungen und Rechnung', maxPessoa: '{nome}: höchstens {n} pro Person.',
  },
};

// Nomes das categorias nos outros idiomas (itens e descrições ficam no texto original do cardápio).
const CATS: Record<string, Partial<Record<Idioma, string>>> = {
  'Pratos Especiais': { en: 'Special Dishes', es: 'Platos Especiales', fr: 'Plats Spéciaux', de: 'Spezialgerichte', 'pt-PT': 'Pratos Especiais' },
  'Escondidinhos': { en: 'Escondidinhos (mash bakes)', es: 'Escondidinhos', fr: 'Escondidinhos', de: 'Escondidinhos' },
  'Grelhas e Espetos': { en: 'Grills and Skewers', es: 'Parrillas y Brochetas', fr: 'Grillades et Brochettes', de: 'Grill und Spieße', 'pt-PT': 'Grelhados e Espetos' },
  'Cervejas': { en: 'Beers', es: 'Cervezas', fr: 'Bières', de: 'Biere', 'pt-PT': 'Cervejas' },
  'Drinks': { en: 'Drinks', es: 'Tragos', fr: 'Cocktails', de: 'Drinks' },
  'Drinks Autorais': { en: 'Signature Drinks', es: 'Tragos de Autor', fr: 'Cocktails Signature', de: 'Signature-Drinks' },
  'Doses': { en: 'Shots', es: 'Dosis', fr: 'Doses', de: 'Shots' },
  'Garrafas': { en: 'Bottles', es: 'Botellas', fr: 'Bouteilles', de: 'Flaschen' },
  'Sucos': { en: 'Juices', es: 'Jugos', fr: 'Jus', de: 'Säfte', 'pt-PT': 'Sumos' },
  'Não Alcoólicos': { en: 'Non-Alcoholic', es: 'Sin Alcohol', fr: 'Sans Alcool', de: 'Alkoholfrei', 'pt-PT': 'Sem Álcool' },
  'Entradinhas': { en: 'Starters', es: 'Entradas', fr: 'Entrées', de: 'Vorspeisen' },
  'Pastéis': { en: 'Pastries (Pastéis)', es: 'Pastelitos', fr: 'Pastéis (chaussons)', de: 'Pastéis (Teigtaschen)' },
  'Sobremesas': { en: 'Desserts', es: 'Postres', fr: 'Desserts', de: 'Desserts' },
  'Burgers': { en: 'Burgers', es: 'Hamburguesas', fr: 'Burgers', de: 'Burger', 'pt-PT': 'Hambúrgueres' },
};

const lerLS = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
interface Ctx { idioma: Idioma; setIdioma: (i: Idioma) => void; t: (k: string, v?: Record<string, string | number>) => string; cat: (nome: string) => string }
const I18nCtx = createContext<Ctx>({ idioma: 'pt-BR', setIdioma: () => {}, t: (k) => k, cat: (n) => n });

export function I18nProvider({ children }: { children: ReactNode }) {
  const [idioma, setId] = useState<Idioma>(() => { const v = lerLS('marreco.idioma') as Idioma; return DIC[v] ? v : 'pt-BR'; });
  const setIdioma = useCallback((i: Idioma) => {
    try { localStorage.setItem('marreco.idioma', i); } catch { /* sem storage */ }
    if (typeof document !== 'undefined') document.documentElement.lang = i;
    setId(i);
  }, []);
  const valor = useMemo<Ctx>(() => ({
    idioma, setIdioma,
    t: (k, v) => (DIC[idioma][k] ?? ptBR[k] ?? k).replace(/\{(\w+)\}/g, (_, n) => String(v?.[n] ?? '')),
    cat: (nome) => CATS[nome]?.[idioma] ?? nome,
  }), [idioma, setIdioma]);
  return <I18nCtx.Provider value={valor}>{children}</I18nCtx.Provider>;
}
export const useI18n = () => useContext(I18nCtx);
