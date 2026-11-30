// ============================================================================
// Notification inbox.
//
// The `type_*` keys mirror the NotificationType union in @seamflow/schemas
// one-for-one, and are looked up at render as t('notifications.type_' + type).
// The API sends `type` + `params` and never rendered text. That is what keeps
// a notification in the READER's language and correct after the thing it
// describes is renamed.
//
// Keep this file identical in seamflow-client. A notification written by one
// app is read in the other.
// ============================================================================

export const cnotifications = {
  en: {
    title: 'Notifications',
    empty: 'Nothing yet',
    emptyBody: "Updates about your orders and messages will show up here.",
    markAllRead: 'Mark all read',
    unreadOne: '1 unread',
    unreadMany: '{count} unread',
    justNow: 'Just now',
    loadFailed: "We couldn't load your notifications. Check your connection and try again.",
    inboxSection: 'In your inbox',
    inboxSectionHint:
      'What gets recorded here. Turning one off stops both the notification and the inbox entry.',
    type_enquiry_received_label: 'New enquiries',
    type_nudge_invoice_missing_label: 'Invoice reminders for new orders',
    type_nudge_inactive_label: 'Reminders when the shop is quiet',
    type_nudge_feed_upload_label: 'Reminders to post your designs',
    type_feed_new_designs_label: 'New designs on the feed',
    type_nudge_unanswered_message_label: 'Reminders to reply to clients',
    type_nudge_balance_due_label: 'Reminders about unpaid balances',
    type_nudge_weekly_summary_label: 'Monday summary of your week',
    type_nudge_design_saved_label: 'Note when clients save your designs',
    type_nudge_verification_label: 'Reminders to verify your shop',
    type_nudge_fitting_waiting_label: 'Ready-for-fitting reminders',
    type_nudge_reorder_label: 'Reminders to order again',

    // ── to the client ──────────────────────────────────────────────────────
    type_quote_received: '{tailorName} sent you a quote for “{orderName}”',
    type_invoice_issued: 'Invoice ready for “{orderName}”',
    type_payment_confirmed: 'Payment received for “{orderName}”, thank you',
    type_order_ready_for_fitting: '“{orderName}” is ready for fitting',
    type_order_ready_for_pickup: '“{orderName}” is ready for pickup',
    type_order_delivered: '“{orderName}” has been delivered',
    type_order_delivery_date_moved: 'New date for “{orderName}”: {date}',
    type_order_cancelled_by_tailor: '{tailorName} cancelled “{orderName}”',

    // ── to the tailor ──────────────────────────────────────────────────────
    type_enquiry_received: 'New enquiry from {clientName}',
    type_quote_accepted: '{clientName} accepted your quote for “{orderName}”',
    type_quote_declined: '{clientName} declined your quote for “{orderName}”',
    type_payment_received: '{clientName} paid for “{orderName}”',
    type_order_claimed: '{clientName} claimed “{orderName}”',

    // ── either side ────────────────────────────────────────────────────────
    type_security_new_device: 'New sign-in on a new device',
    type_security_phone_verified: 'Your phone number is verified',
    type_moderation_outcome: 'We reviewed your report',
  },
  fr: {
    title: 'Notifications',
    empty: 'Rien pour le moment',
    emptyBody:
      'Les mises à jour de vos commandes et messages apparaîtront ici.',
    markAllRead: 'Tout marquer comme lu',
    unreadOne: '1 non lue',
    unreadMany: '{count} non lues',
    justNow: "À l'instant",
    loadFailed:
      'Impossible de charger vos notifications. Vérifiez votre connexion et réessayez.',
    inboxSection: 'Dans votre boîte',
    inboxSectionHint:
      'Ce qui est enregistré ici. En désactiver un arrête à la fois la notification et l’entrée.',
    type_enquiry_received_label: 'Nouvelles demandes',
    type_nudge_invoice_missing_label: 'Rappels de facture pour les nouvelles commandes',
    type_nudge_inactive_label: 'Rappels quand l’atelier est calme',
    type_nudge_feed_upload_label: 'Rappels pour publier vos modèles',
    type_feed_new_designs_label: 'Nouveaux modèles dans le fil',
    type_nudge_unanswered_message_label: 'Rappels pour répondre aux clients',
    type_nudge_balance_due_label: 'Rappels de soldes impayés',
    type_nudge_weekly_summary_label: 'Résumé de votre semaine le lundi',
    type_nudge_design_saved_label: 'Avis quand des clients enregistrent vos modèles',
    type_nudge_verification_label: 'Rappels pour vérifier votre atelier',
    type_nudge_fitting_waiting_label: 'Rappels de tenue prête pour l’essayage',
    type_nudge_reorder_label: 'Rappels pour commander à nouveau',

    type_quote_received: '{tailorName} vous a envoyé un devis pour « {orderName} »',
    type_invoice_issued: 'Facture prête pour « {orderName} »',
    type_payment_confirmed: 'Paiement reçu pour « {orderName} », merci',
    type_order_ready_for_fitting: '« {orderName} » est prêt pour l’essayage',
    type_order_ready_for_pickup: '« {orderName} » est prêt à être retiré',
    type_order_delivered: '« {orderName} » a été livré',
    type_order_delivery_date_moved:
      'Nouvelle date pour « {orderName} » : {date}',
    type_order_cancelled_by_tailor: '{tailorName} a annulé « {orderName} »',

    type_enquiry_received: 'Nouvelle demande de {clientName}',
    type_quote_accepted: '{clientName} a accepté votre devis pour « {orderName} »',
    type_quote_declined: '{clientName} a refusé votre devis pour « {orderName} »',
    type_payment_received: '{clientName} a payé « {orderName} »',
    type_order_claimed: '{clientName} a récupéré « {orderName} »',

    type_security_new_device: 'Nouvelle connexion sur un nouvel appareil',
    type_security_phone_verified: 'Votre numéro de téléphone est vérifié',
    type_moderation_outcome: 'Nous avons examiné votre signalement',
  },
  pt: {
    title: 'Notificações',
    empty: 'Ainda nada',
    emptyBody: 'As novidades sobre as suas encomendas e mensagens aparecem aqui.',
    markAllRead: 'Marcar tudo como lido',
    unreadOne: '1 por ler',
    unreadMany: '{count} por ler',
    justNow: 'Agora mesmo',
    loadFailed:
      'Não foi possível carregar as suas notificações. Verifique a ligação e tente novamente.',
    inboxSection: 'Na sua caixa de entrada',
    inboxSectionHint:
      'O que fica registado aqui. Desligar um item impede a notificação e o registo na caixa de entrada.',
    type_enquiry_received_label: 'Novos pedidos de informação',
    type_nudge_invoice_missing_label: 'Lembretes de fatura para novas encomendas',
    type_nudge_inactive_label: 'Lembretes quando a loja está parada',
    type_nudge_feed_upload_label: 'Lembretes para publicar os seus modelos',
    type_feed_new_designs_label: 'Novos modelos no feed',
    type_nudge_unanswered_message_label: 'Lembretes para responder a clientes',
    type_nudge_balance_due_label: 'Lembretes de saldos por pagar',
    type_nudge_weekly_summary_label: 'Resumo da semana à segunda-feira',
    type_nudge_design_saved_label: 'Aviso quando clientes guardam os seus modelos',
    type_nudge_verification_label: 'Lembretes para verificar a sua loja',
    type_nudge_fitting_waiting_label: 'Lembretes de roupa pronta para prova',
    type_nudge_reorder_label: 'Lembretes para encomendar outra vez',

    // ── para o cliente ─────────────────────────────────────────────────────
    type_quote_received: '{tailorName} enviou-lhe um orçamento para “{orderName}”',
    type_invoice_issued: 'Fatura pronta para “{orderName}”',
    type_payment_confirmed: 'Pagamento recebido para “{orderName}”, obrigado',
    type_order_ready_for_fitting: '“{orderName}” está pronta para prova',
    type_order_ready_for_pickup: '“{orderName}” está pronta para levantar',
    type_order_delivered: '“{orderName}” foi entregue',
    type_order_delivery_date_moved: 'Nova data para “{orderName}”: {date}',
    type_order_cancelled_by_tailor: '{tailorName} cancelou “{orderName}”',

    // ── para o alfaiate ────────────────────────────────────────────────────
    type_enquiry_received: 'Novo pedido de informação de {clientName}',
    type_quote_accepted: '{clientName} aceitou o seu orçamento para “{orderName}”',
    type_quote_declined: '{clientName} recusou o seu orçamento para “{orderName}”',
    type_payment_received: '{clientName} pagou “{orderName}”',
    type_order_claimed: '{clientName} reclamou “{orderName}”',

    // ── de ambos os lados ──────────────────────────────────────────────────
    type_security_new_device: 'Novo início de sessão num dispositivo novo',
    type_security_phone_verified: 'O seu número de telemóvel está verificado',
    type_moderation_outcome: 'Analisámos a sua denúncia',
  },
  es: {
    title: 'Notificaciones',
    empty: 'Nada todavía',
    emptyBody: 'Las novedades sobre sus pedidos y mensajes aparecerán aquí.',
    markAllRead: 'Marcar todo como leído',
    unreadOne: '1 sin leer',
    unreadMany: '{count} sin leer',
    justNow: 'Ahora mismo',
    loadFailed:
      'No pudimos cargar sus notificaciones. Revise su conexión e intente de nuevo.',
    inboxSection: 'En su bandeja',
    inboxSectionHint:
      'Lo que queda registrado aquí. Desactivar uno detiene la notificación y el registro en la bandeja.',
    type_enquiry_received_label: 'Nuevas consultas',
    type_nudge_invoice_missing_label: 'Recordatorios de factura para pedidos nuevos',
    type_nudge_inactive_label: 'Recordatorios cuando el taller está tranquilo',
    type_nudge_feed_upload_label: 'Recordatorios para publicar tus diseños',
    type_feed_new_designs_label: 'Nuevos diseños en el feed',
    type_nudge_unanswered_message_label: 'Recordatorios para responder a clientes',
    type_nudge_balance_due_label: 'Recordatorios de saldos pendientes',
    type_nudge_weekly_summary_label: 'Resumen de tu semana los lunes',
    type_nudge_design_saved_label: 'Aviso cuando clientes guardan tus diseños',
    type_nudge_verification_label: 'Recordatorios para verificar tu taller',
    type_nudge_fitting_waiting_label: 'Recordatorios de atuendo listo para la prueba',
    type_nudge_reorder_label: 'Recordatorios para volver a pedir',

    // ── al cliente ─────────────────────────────────────────────────────────
    type_quote_received: '{tailorName} le envió una cotización por “{orderName}”',
    type_invoice_issued: 'Factura lista para “{orderName}”',
    type_payment_confirmed: 'Pago recibido por “{orderName}”, gracias',
    type_order_ready_for_fitting: '“{orderName}” está lista para la prueba',
    type_order_ready_for_pickup: '“{orderName}” está lista para recoger',
    type_order_delivered: '“{orderName}” fue entregada',
    type_order_delivery_date_moved: 'Nueva fecha para “{orderName}”: {date}',
    type_order_cancelled_by_tailor: '{tailorName} canceló “{orderName}”',

    // ── al sastre ──────────────────────────────────────────────────────────
    type_enquiry_received: 'Nueva consulta de {clientName}',
    type_quote_accepted: '{clientName} aceptó su cotización por “{orderName}”',
    type_quote_declined: '{clientName} rechazó su cotización por “{orderName}”',
    type_payment_received: '{clientName} pagó “{orderName}”',
    type_order_claimed: '{clientName} reclamó “{orderName}”',

    // ── ambos lados ────────────────────────────────────────────────────────
    type_security_new_device: 'Nuevo inicio de sesión en un dispositivo nuevo',
    type_security_phone_verified: 'Su número de teléfono está verificado',
    type_moderation_outcome: 'Revisamos su reporte',
  },
  sw: {
    title: 'Arifa',
    empty: 'Bado hakuna kitu',
    emptyBody: 'Habari kuhusu maagizo na ujumbe wako zitaonekana hapa.',
    markAllRead: 'Weka zote kuwa zimesomwa',
    unreadOne: '1 haijasomwa',
    unreadMany: '{count} hazijasomwa',
    justNow: 'Sasa hivi',
    loadFailed:
      'Hatukuweza kupakia arifa zako. Angalia muunganisho wako kisha ujaribu tena.',
    inboxSection: 'Kwenye kikasha chako',
    inboxSectionHint:
      'Kinachohifadhiwa hapa. Kuzima kimoja kunazuia arifa na pia kumbukumbu ya kikasha.',
    type_enquiry_received_label: 'Maswali mapya',
    type_nudge_invoice_missing_label: 'Vikumbusho vya ankara kwa oda mpya',
    type_nudge_inactive_label: 'Vikumbusho duka likiwa kimya',
    type_nudge_feed_upload_label: 'Vikumbusho vya kuweka mitindo yako',
    type_feed_new_designs_label: 'Mitindo mipya kwenye mlisho',
    type_nudge_unanswered_message_label: 'Vikumbusho vya kujibu wateja',
    type_nudge_balance_due_label: 'Vikumbusho vya salio lisilolipwa',
    type_nudge_weekly_summary_label: 'Muhtasari wa wiki yako kila Jumatatu',
    type_nudge_design_saved_label: 'Taarifa wateja wakihifadhi mitindo yako',
    type_nudge_verification_label: 'Vikumbusho vya kuthibitisha duka lako',
    type_nudge_fitting_waiting_label: 'Vikumbusho vya vazi tayari kupimwa',
    type_nudge_reorder_label: 'Vikumbusho vya kuagiza tena',

    // ── kwa mteja ──────────────────────────────────────────────────────────
    type_quote_received: '{tailorName} amekutumia bei ya “{orderName}”',
    type_invoice_issued: 'Ankara iko tayari kwa “{orderName}”',
    type_payment_confirmed: 'Malipo yamepokelewa kwa “{orderName}”, asante',
    type_order_ready_for_fitting: '“{orderName}” iko tayari kupimwa',
    type_order_ready_for_pickup: '“{orderName}” iko tayari kuchukuliwa',
    type_order_delivered: '“{orderName}” imekabidhiwa',
    type_order_delivery_date_moved: 'Tarehe mpya ya “{orderName}”: {date}',
    type_order_cancelled_by_tailor: '{tailorName} ameghairi “{orderName}”',

    // ── kwa mshonaji ───────────────────────────────────────────────────────
    type_enquiry_received: 'Swali jipya kutoka kwa {clientName}',
    type_quote_accepted: '{clientName} amekubali bei yako ya “{orderName}”',
    type_quote_declined: '{clientName} amekataa bei yako ya “{orderName}”',
    type_payment_received: '{clientName} amelipa “{orderName}”',
    type_order_claimed: '{clientName} amedai “{orderName}”',

    // ── pande zote mbili ───────────────────────────────────────────────────
    type_security_new_device: 'Kuingia kwa mara ya kwanza kwenye kifaa kipya',
    type_security_phone_verified: 'Namba yako ya simu imethibitishwa',
    type_moderation_outcome: 'Tumepitia ripoti yako',
  },
  ar: {
    title: 'الإشعارات',
    empty: 'لا شيء بعد',
    emptyBody: 'ستظهر هنا مستجدّات طلباتك ورسائلك.',
    markAllRead: 'تعليم الكل كمقروء',
    unreadOne: 'واحد غير مقروء',
    unreadMany: '{count} غير مقروء',
    justNow: 'الآن',
    loadFailed: 'تعذّر تحميل إشعاراتك. تحقّق من اتصالك وحاول مرة أخرى.',
    inboxSection: 'في صندوق الوارد',
    inboxSectionHint:
      'ما يُسجَّل هنا. إيقاف أي منها يوقف الإشعار وسجل الوارد معًا.',
    type_enquiry_received_label: 'استفسارات جديدة',
    type_nudge_invoice_missing_label: 'تذكيرات الفواتير للطلبات الجديدة',
    type_nudge_inactive_label: 'تذكيرات عندما يكون المشغل هادئًا',
    type_nudge_feed_upload_label: 'تذكيرات لنشر تصاميمك',
    type_feed_new_designs_label: 'تصاميم جديدة في الصفحة',
    type_nudge_unanswered_message_label: 'تذكيرات للرد على العملاء',
    type_nudge_balance_due_label: 'تذكيرات بالمبالغ غير المدفوعة',
    type_nudge_weekly_summary_label: 'ملخص أسبوعك يوم الاثنين',
    type_nudge_design_saved_label: 'تنبيه عندما يحفظ العملاء تصاميمك',
    type_nudge_verification_label: 'تذكيرات لتوثيق مشغلك',
    type_nudge_fitting_waiting_label: 'تذكيرات بأن الملابس جاهزة للقياس',
    type_nudge_reorder_label: 'تذكيرات لطلب جديد',

    // ── إلى العميل ─────────────────────────────────────────────────────────
    type_quote_received: 'أرسل لك {tailorName} عرض سعر لـ «{orderName}»',
    type_invoice_issued: 'الفاتورة جاهزة لـ «{orderName}»',
    type_payment_confirmed: 'تم استلام الدفعة عن «{orderName}»، شكرًا لك',
    type_order_ready_for_fitting: '«{orderName}» جاهز للقياس',
    type_order_ready_for_pickup: '«{orderName}» جاهز للاستلام',
    type_order_delivered: 'تم تسليم «{orderName}»',
    type_order_delivery_date_moved: 'موعد جديد لـ «{orderName}»: {date}',
    type_order_cancelled_by_tailor: 'ألغى {tailorName} الطلب «{orderName}»',

    // ── إلى الخيّاط ────────────────────────────────────────────────────────
    type_enquiry_received: 'استفسار جديد من {clientName}',
    type_quote_accepted: 'قبِل {clientName} عرض سعرك لـ «{orderName}»',
    type_quote_declined: 'رفض {clientName} عرض سعرك لـ «{orderName}»',
    type_payment_received: 'دفع {clientName} مقابل «{orderName}»',
    type_order_claimed: 'استلم {clientName} الطلب «{orderName}»',

    // ── لكلا الطرفين ───────────────────────────────────────────────────────
    type_security_new_device: 'تسجيل دخول جديد من جهاز جديد',
    type_security_phone_verified: 'تم تأكيد رقم هاتفك',
    type_moderation_outcome: 'راجعنا بلاغك',
  },
};
