// Localized push copy for the gentle "come back" nudges. Like
// reminder-templates.ts this is server-side copy, so it is a small parallel
// dictionary rather than the app's t(). Keep the languages in step with the
// app's LanguageCode.
//
// TONE. These go to people who did nothing wrong. Every line offers something
// (a reminder, a new client, a style) and none of them scolds — no "you
// haven't", no exclamation marks, no fake urgency. Counts are left out on
// purpose so no line needs plural forms.

type Lang = 'en' | 'fr' | 'pt' | 'es' | 'sw' | 'ar';

export type NudgeKind =
  | 'invoiceMissingOne'
  | 'invoiceMissingMany'
  | 'inactive'
  | 'firstOrder'
  | 'feedUpload'
  | 'newDesigns'
  | 'balanceDue'
  | 'unanswered'
  | 'designSaved'
  | 'weeklySummary'
  | 'verification'
  | 'fittingWaiting'
  | 'reorder';

interface Copy {
  /** `{business}` = shop name, `{order}` = order name. */
  title: string;
  body: string;
}

const COPY: Record<Lang, Record<NudgeKind, Copy>> = {
  en: {
    invoiceMissingOne: {
      title: '{order}',
      body: 'No invoice yet for this order. Create one so you and your client both know what has been paid.',
    },
    invoiceMissingMany: {
      title: '{business}',
      body: 'A few of your new orders have no invoice yet. Create them so every payment is tracked.',
    },
    inactive: {
      title: '{business}',
      body: 'It has been a while since your last order. Add the next one to SeamFlow and we will remind you before it is due.',
    },
    firstOrder: {
      title: '{business}',
      body: 'Ready for your first order? Add it in under a minute and SeamFlow will remind you before it is due.',
    },
    feedUpload: {
      title: '{business}',
      body: 'Show off your latest work. Post a design to the feed so new clients can find you.',
    },
    newDesigns: {
      title: 'New on SeamFlow',
      body: 'Fresh designs from tailors just landed. Find a style for your next outfit.',
    },
    balanceDue: {
      title: '{order}',
      body: 'This order was delivered and part of the payment is still open. A quick word with your client keeps your money in order.',
    },
    unanswered: {
      title: '{business}',
      body: 'A client is waiting for your reply. Answering quickly is how new clients become regulars.',
    },
    designSaved: {
      title: '{business}',
      body: 'Clients saved your designs this week. Post another one while they are looking.',
    },
    weeklySummary: {
      title: 'Your week at {business}',
      body: 'Due this week: {due} · Unpaid invoices: {unpaid}',
    },
    verification: {
      title: '{business}',
      body: 'Get the verified mark on your shop. Clients trust verified tailors more, and it only takes a few minutes.',
    },
    fittingWaiting: {
      title: '{order}',
      body: 'Your outfit is ready for fitting. Visit {tailor} when you can.',
    },
    reorder: {
      title: '{tailor}',
      body: 'Planning your next outfit? {tailor} still has your measurements.',
    },
  },
  fr: {
    invoiceMissingOne: {
      title: '{order}',
      body: 'Pas encore de facture pour cette commande. Créez-la pour que vous et votre client sachiez ce qui est payé.',
    },
    invoiceMissingMany: {
      title: '{business}',
      body: "Quelques nouvelles commandes n'ont pas encore de facture. Créez-les pour suivre chaque paiement.",
    },
    inactive: {
      title: '{business}',
      body: 'Cela fait un moment depuis votre dernière commande. Ajoutez la prochaine sur SeamFlow et nous vous rappellerons avant la date.',
    },
    firstOrder: {
      title: '{business}',
      body: 'Prêt pour votre première commande ? Ajoutez-la en moins d’une minute et SeamFlow vous rappellera avant la date.',
    },
    feedUpload: {
      title: '{business}',
      body: 'Montrez vos dernières créations. Publiez un modèle dans le fil pour que de nouveaux clients vous trouvent.',
    },
    newDesigns: {
      title: 'Nouveau sur SeamFlow',
      body: 'De nouveaux modèles de couturiers viennent d’arriver. Trouvez le style de votre prochaine tenue.',
    },
    balanceDue: {
      title: '{order}',
      body: 'Cette commande a été livrée et une partie du paiement reste ouverte. Un petit mot à votre client garde vos comptes en ordre.',
    },
    unanswered: {
      title: '{business}',
      body: 'Un client attend votre réponse. Répondre vite, c’est ainsi que les nouveaux clients deviennent des habitués.',
    },
    designSaved: {
      title: '{business}',
      body: 'Des clients ont enregistré vos modèles cette semaine. Publiez-en un autre pendant qu’ils regardent.',
    },
    weeklySummary: {
      title: 'Votre semaine chez {business}',
      body: 'À livrer cette semaine : {due} · Factures impayées : {unpaid}',
    },
    verification: {
      title: '{business}',
      body: 'Obtenez le badge vérifié pour votre atelier. Les clients font plus confiance aux couturiers vérifiés, et cela ne prend que quelques minutes.',
    },
    fittingWaiting: {
      title: '{order}',
      body: 'Votre tenue est prête pour l’essayage. Passez chez {tailor} quand vous pouvez.',
    },
    reorder: {
      title: '{tailor}',
      body: 'Vous préparez votre prochaine tenue ? {tailor} a toujours vos mesures.',
    },
  },
  pt: {
    invoiceMissingOne: {
      title: '{order}',
      body: 'Esta encomenda ainda não tem fatura. Crie uma para que você e o cliente saibam o que foi pago.',
    },
    invoiceMissingMany: {
      title: '{business}',
      body: 'Algumas encomendas novas ainda não têm fatura. Crie-as para acompanhar cada pagamento.',
    },
    inactive: {
      title: '{business}',
      body: 'Já passou algum tempo desde a última encomenda. Adicione a próxima no SeamFlow e lembramos antes da data.',
    },
    firstOrder: {
      title: '{business}',
      body: 'Pronto para a primeira encomenda? Adicione-a em menos de um minuto e o SeamFlow lembra antes da data.',
    },
    feedUpload: {
      title: '{business}',
      body: 'Mostre o seu trabalho mais recente. Publique um modelo no feed para que novos clientes o encontrem.',
    },
    newDesigns: {
      title: 'Novidades no SeamFlow',
      body: 'Acabaram de chegar novos modelos de alfaiates. Encontre o estilo da sua próxima roupa.',
    },
    balanceDue: {
      title: '{order}',
      body: 'Esta encomenda foi entregue e parte do pagamento ainda está em aberto. Uma palavra rápida ao cliente mantém as contas em dia.',
    },
    unanswered: {
      title: '{business}',
      body: 'Um cliente está à espera da sua resposta. Responder depressa é como novos clientes se tornam habituais.',
    },
    designSaved: {
      title: '{business}',
      body: 'Clientes guardaram os seus modelos esta semana. Publique outro enquanto estão a ver.',
    },
    weeklySummary: {
      title: 'A sua semana na {business}',
      body: 'Para entregar esta semana: {due} · Faturas por pagar: {unpaid}',
    },
    verification: {
      title: '{business}',
      body: 'Obtenha o selo de verificado para a sua loja. Os clientes confiam mais em alfaiates verificados, e leva só alguns minutos.',
    },
    fittingWaiting: {
      title: '{order}',
      body: 'A sua roupa está pronta para prova. Passe por {tailor} quando puder.',
    },
    reorder: {
      title: '{tailor}',
      body: 'A planear a próxima roupa? {tailor} ainda tem as suas medidas.',
    },
  },
  es: {
    invoiceMissingOne: {
      title: '{order}',
      body: 'Este pedido aún no tiene factura. Créala para que tú y tu cliente sepan lo que se ha pagado.',
    },
    invoiceMissingMany: {
      title: '{business}',
      body: 'Algunos pedidos nuevos aún no tienen factura. Créalas para llevar el control de cada pago.',
    },
    inactive: {
      title: '{business}',
      body: 'Ha pasado un tiempo desde tu último pedido. Añade el siguiente en SeamFlow y te lo recordaremos antes de la fecha.',
    },
    firstOrder: {
      title: '{business}',
      body: '¿Listo para tu primer pedido? Añádelo en menos de un minuto y SeamFlow te lo recordará antes de la fecha.',
    },
    feedUpload: {
      title: '{business}',
      body: 'Muestra tu trabajo más reciente. Publica un diseño en el feed para que nuevos clientes te encuentren.',
    },
    newDesigns: {
      title: 'Novedades en SeamFlow',
      body: 'Acaban de llegar nuevos diseños de sastres. Encuentra el estilo de tu próximo atuendo.',
    },
    balanceDue: {
      title: '{order}',
      body: 'Este pedido se entregó y parte del pago sigue pendiente. Una palabra rápida con tu cliente mantiene tus cuentas en orden.',
    },
    unanswered: {
      title: '{business}',
      body: 'Un cliente espera tu respuesta. Responder rápido es como los clientes nuevos se vuelven habituales.',
    },
    designSaved: {
      title: '{business}',
      body: 'Clientes guardaron tus diseños esta semana. Publica otro mientras están mirando.',
    },
    weeklySummary: {
      title: 'Tu semana en {business}',
      body: 'Para entregar esta semana: {due} · Facturas sin pagar: {unpaid}',
    },
    verification: {
      title: '{business}',
      body: 'Consigue la marca de verificado para tu taller. Los clientes confían más en sastres verificados, y solo toma unos minutos.',
    },
    fittingWaiting: {
      title: '{order}',
      body: 'Tu atuendo está listo para la prueba. Pasa por {tailor} cuando puedas.',
    },
    reorder: {
      title: '{tailor}',
      body: '¿Planeando tu próximo atuendo? {tailor} todavía tiene tus medidas.',
    },
  },
  sw: {
    invoiceMissingOne: {
      title: '{order}',
      body: 'Oda hii bado haina ankara. Itengeneze ili wewe na mteja wako mjue kilicholipwa.',
    },
    invoiceMissingMany: {
      title: '{business}',
      body: 'Baadhi ya oda zako mpya bado hazina ankara. Zitengeneze ili kila malipo yafuatiliwe.',
    },
    inactive: {
      title: '{business}',
      body: 'Imepita muda tangu oda yako ya mwisho. Ongeza inayofuata kwenye SeamFlow nasi tutakukumbusha kabla ya siku yake.',
    },
    firstOrder: {
      title: '{business}',
      body: 'Uko tayari kwa oda yako ya kwanza? Iongeze kwa chini ya dakika moja na SeamFlow itakukumbusha kabla ya siku yake.',
    },
    feedUpload: {
      title: '{business}',
      body: 'Onyesha kazi yako mpya. Weka mtindo kwenye mlisho ili wateja wapya wakupate.',
    },
    newDesigns: {
      title: 'Mapya kwenye SeamFlow',
      body: 'Mitindo mipya kutoka kwa washonaji imefika. Chagua mtindo wa vazi lako lijalo.',
    },
    balanceDue: {
      title: '{order}',
      body: 'Oda hii imekabidhiwa na sehemu ya malipo bado haijalipwa. Neno fupi kwa mteja wako huweka hesabu zako sawa.',
    },
    unanswered: {
      title: '{business}',
      body: 'Mteja anasubiri jibu lako. Kujibu haraka ndiko kunakowafanya wateja wapya warudi.',
    },
    designSaved: {
      title: '{business}',
      body: 'Wateja wamehifadhi mitindo yako wiki hii. Weka mwingine wakati bado wanaangalia.',
    },
    weeklySummary: {
      title: 'Wiki yako katika {business}',
      body: 'Za kukabidhi wiki hii: {due} · Ankara zisizolipwa: {unpaid}',
    },
    verification: {
      title: '{business}',
      body: 'Pata alama ya kuthibitishwa kwa duka lako. Wateja huwaamini zaidi washonaji waliothibitishwa, na inachukua dakika chache tu.',
    },
    fittingWaiting: {
      title: '{order}',
      body: 'Vazi lako liko tayari kupimwa. Mtembelee {tailor} ukipata nafasi.',
    },
    reorder: {
      title: '{tailor}',
      body: 'Unapanga vazi lako lijalo? {tailor} bado ana vipimo vyako.',
    },
  },
  ar: {
    invoiceMissingOne: {
      title: '{order}',
      body: 'لا توجد فاتورة لهذا الطلب بعد. أنشئها ليعرف كلاكما ما تم دفعه.',
    },
    invoiceMissingMany: {
      title: '{business}',
      body: 'بعض طلباتك الجديدة بلا فاتورة بعد. أنشئها لتتابع كل دفعة.',
    },
    inactive: {
      title: '{business}',
      body: 'مرّ وقت منذ آخر طلب لك. أضف الطلب التالي في SeamFlow وسنذكّرك قبل موعده.',
    },
    firstOrder: {
      title: '{business}',
      body: 'هل أنت مستعد لطلبك الأول؟ أضفه في أقل من دقيقة وسيذكّرك SeamFlow قبل موعده.',
    },
    feedUpload: {
      title: '{business}',
      body: 'اعرض أحدث أعمالك. انشر تصميمًا في الصفحة ليجدك عملاء جدد.',
    },
    newDesigns: {
      title: 'جديد على SeamFlow',
      body: 'وصلت تصاميم جديدة من الخياطين. اعثر على أسلوب إطلالتك القادمة.',
    },
    balanceDue: {
      title: '{order}',
      body: 'تم تسليم هذا الطلب وما زال جزء من الدفع مفتوحًا. كلمة سريعة مع عميلك تحفظ حساباتك.',
    },
    unanswered: {
      title: '{business}',
      body: 'عميل ينتظر ردك. الرد السريع هو ما يجعل العملاء الجدد يعودون.',
    },
    designSaved: {
      title: '{business}',
      body: 'حفظ العملاء تصاميمك هذا الأسبوع. انشر تصميمًا آخر وهم يتصفحون.',
    },
    weeklySummary: {
      title: 'أسبوعك في {business}',
      body: 'للتسليم هذا الأسبوع: {due} · فواتير غير مدفوعة: {unpaid}',
    },
    verification: {
      title: '{business}',
      body: 'احصل على علامة التحقق لمشغلك. يثق العملاء أكثر بالخياطين الموثَّقين، والأمر يستغرق دقائق فقط.',
    },
    fittingWaiting: {
      title: '{order}',
      body: 'ملابسك جاهزة للقياس. زر {tailor} عندما يناسبك.',
    },
    reorder: {
      title: '{tailor}',
      body: 'تخطط لإطلالتك القادمة؟ ما زالت قياساتك لدى {tailor}.',
    },
  },
};

export function nudgeMessage(
  kind: NudgeKind,
  lang: string | null | undefined,
  vars: {
    business?: string;
    order?: string;
    tailor?: string;
    due?: number;
    unpaid?: number;
  } = {},
): { title: string; body: string } {
  const L: Lang = lang && lang in COPY ? (lang as Lang) : 'en';
  const c = COPY[L][kind];
  const fill = (s: string) =>
    s
      .replace('{business}', vars.business ?? 'SeamFlow')
      .replace('{order}', vars.order ?? '')
      .replace(/\{tailor\}/g, vars.tailor ?? 'SeamFlow')
      .replace('{due}', String(vars.due ?? 0))
      .replace('{unpaid}', String(vars.unpaid ?? 0));
  return { title: fill(c.title), body: fill(c.body) };
}
