// ============================================================
// RBAC: Roles, Services, Functions, Modules, Permissions
// ============================================================

export type PermissionAction =
  | 'view' | 'add' | 'edit' | 'delete' | 'validate' | 'approve'
  | 'print' | 'download' | 'export' | 'cancel' | 'refund' | 'assign' | 'reports'

export type ModuleKey =
  | 'dashboard' | 'students' | 'higher_students' | 'guardians' | 'classes' | 'subjects'
  | 'teachers' | 'staff' | 'enrollments' | 'schedule' | 'attendance' | 'higher_attendance'
  | 'surveillance' | 'discipline' | 'grades' | 'higher_grades' | 'reports' | 'higher_transcripts'
  | 'payments' | 'fee_types' | 'invoices' | 'unpaid' | 'expenses' | 'financial_report'
  | 'canteen' | 'transport' | 'library' | 'infirmary' | 'supplies' | 'activities'
  | 'messages' | 'documents' | 'hr' | 'members' | 'settings' | 'activity_log'
  | 'higher' | 'teacher_schedule' | 'teacher_attendance' | 'teacher_payroll'
  | 'surveillance_reports' | 'surveillance_planning'

export const ALL_MODULES: { key: ModuleKey; label: string; group: string }[] = [
  { key: 'dashboard', label: 'Tableau de bord', group: 'Général' },
  { key: 'students', label: 'Élèves', group: 'Scolarité' },
  { key: 'higher_students', label: 'Étudiants', group: 'Scolarité' },
  { key: 'guardians', label: 'Parents & Tuteurs', group: 'Scolarité' },
  { key: 'enrollments', label: 'Inscriptions', group: 'Scolarité' },
  { key: 'classes', label: 'Classes & Matières', group: 'Scolarité' },
  { key: 'subjects', label: 'Matières', group: 'Scolarité' },
  { key: 'teachers', label: 'Enseignants', group: 'Pédagogie' },
  { key: 'staff', label: 'Personnel', group: 'Ressources humaines' },
  { key: 'schedule', label: 'Emploi du temps', group: 'Pédagogie' },
  { key: 'attendance', label: 'Présences & Retards', group: 'Vie scolaire' },
  { key: 'higher_attendance', label: 'Absences (Sup.)', group: 'Vie scolaire' },
  { key: 'surveillance', label: 'Surveillance générale', group: 'Vie scolaire' },
  { key: 'surveillance_reports', label: 'Rapports de surveillance', group: 'Vie scolaire' },
  { key: 'surveillance_planning', label: 'Planning des surveillants', group: 'Vie scolaire' },
  { key: 'discipline', label: 'Discipline', group: 'Vie scolaire' },
  { key: 'grades', label: 'Notes', group: 'Pédagogie' },
  { key: 'higher_grades', label: 'Notes (Sup.)', group: 'Pédagogie' },
  { key: 'reports', label: 'Bulletins', group: 'Pédagogie' },
  { key: 'higher_transcripts', label: 'Relevés de notes', group: 'Pédagogie' },
  { key: 'payments', label: 'Paiements', group: 'Finances' },
  { key: 'fee_types', label: 'Frais & Tarifs', group: 'Finances' },
  { key: 'invoices', label: 'Factures & Reçus', group: 'Finances' },
  { key: 'unpaid', label: 'Impayés & Recouvrement', group: 'Finances' },
  { key: 'expenses', label: 'Dépenses', group: 'Finances' },
  { key: 'financial_report', label: 'Rapports financiers', group: 'Finances' },
  { key: 'canteen', label: 'Cantine', group: 'Services' },
  { key: 'transport', label: 'Transport', group: 'Services' },
  { key: 'library', label: 'Bibliothèque', group: 'Services' },
  { key: 'infirmary', label: 'Infirmerie', group: 'Services' },
  { key: 'supplies', label: 'Fournitures', group: 'Services' },
  { key: 'activities', label: 'Activités scolaires', group: 'Services' },
  { key: 'messages', label: 'Communications', group: 'Services' },
  { key: 'documents', label: 'Documents PDF', group: 'Services' },
  { key: 'hr', label: 'Ressources humaines', group: 'Administration' },
  { key: 'teacher_schedule', label: 'Emploi du temps ens.', group: 'Ressources humaines' },
  { key: 'teacher_attendance', label: 'Pointage enseignants', group: 'Ressources humaines' },
  { key: 'teacher_payroll', label: 'Paie des enseignants', group: 'Ressources humaines' },
  { key: 'members', label: 'Équipe & rôles', group: 'Administration' },
  { key: 'settings', label: 'Paramètres', group: 'Administration' },
  { key: 'activity_log', label: "Journal d'activité", group: 'Administration' },
  { key: 'higher', label: 'Enseignement supérieur', group: 'Supérieur' },
]

export const ALL_ACTIONS: { key: PermissionAction; label: string }[] = [
  { key: 'view', label: 'Voir' },
  { key: 'add', label: 'Ajouter' },
  { key: 'edit', label: 'Modifier' },
  { key: 'delete', label: 'Supprimer' },
  { key: 'validate', label: 'Valider' },
  { key: 'approve', label: 'Approuver' },
  { key: 'print', label: 'Imprimer' },
  { key: 'download', label: 'Télécharger' },
  { key: 'export', label: 'Exporter' },
  { key: 'cancel', label: 'Annuler' },
  { key: 'refund', label: 'Rembourser' },
  { key: 'assign', label: 'Affecter' },
  { key: 'reports', label: 'Consulter rapports' },
]

// ============================================================
// SERVICES (22 predefined)
// ============================================================
export const DEFAULT_SERVICES: { code: string; name: string; description: string; sort_order: number }[] = [
  { code: 'direction', name: 'Direction', description: 'Direction générale de l’établissement', sort_order: 1 },
  { code: 'administration', name: 'Administration', description: 'Services administratifs', sort_order: 2 },
  { code: 'scolarite', name: 'Scolarité', description: 'Bureau de la scolarité et inscriptions', sort_order: 3 },
  { code: 'etudes', name: 'Direction des études', description: 'Organisation pédagogique', sort_order: 4 },
  { code: 'pedagogie', name: 'Pédagogie', description: 'Coordination pédagogique', sort_order: 5 },
  { code: 'finance', name: 'Finance / Comptabilité', description: 'Gestion financière et comptable', sort_order: 6 },
  { code: 'caisse', name: 'Caisse', description: 'Encaissements et paiements', sort_order: 7 },
  { code: 'rh', name: 'Ressources humaines', description: 'Gestion du personnel', sort_order: 8 },
  { code: 'vie_scolaire', name: 'Vie scolaire', description: 'Vie scolaire et surveillance', sort_order: 9 },
  { code: 'surveillance', name: 'Surveillance générale', description: 'Bureau du surveillant général', sort_order: 10 },
  { code: 'discipline', name: 'Discipline', description: 'Gestion de la discipline', sort_order: 11 },
  { code: 'orientation', name: 'Orientation', description: 'Orientation et accompagnement', sort_order: 12 },
  { code: 'sante', name: 'Santé scolaire', description: 'Infirmerie et santé', sort_order: 13 },
  { code: 'bibliotheque', name: 'Bibliothèque', description: 'Centre de documentation', sort_order: 14 },
  { code: 'informatique', name: 'Informatique', description: 'Services informatiques', sort_order: 15 },
  { code: 'logistique', name: 'Logistique', description: 'Logistique et services généraux', sort_order: 16 },
  { code: 'transport', name: 'Transport', description: 'Transport scolaire', sort_order: 17 },
  { code: 'cantine', name: 'Cantine', description: 'Restauration scolaire', sort_order: 18 },
  { code: 'maintenance', name: 'Maintenance', description: 'Maintenance des équipements', sort_order: 19 },
  { code: 'communication', name: 'Communication', description: 'Relations et communication', sort_order: 20 },
  { code: 'securite', name: 'Sécurité', description: 'Sécurité de l’établissement', sort_order: 21 },
  { code: 'entretien', name: 'Entretien', description: 'Hygiène et entretien', sort_order: 22 },
]

// ============================================================
// FUNCTIONS (predefined, mapped to services)
// ============================================================
export type FunctionDef = {
  code: string; name: string; service: string; category: string; is_teaching?: boolean
}

export const DEFAULT_FUNCTIONS: FunctionDef[] = [
  // Direction
  { code: 'proprietaire', name: 'Propriétaire / Administrateur principal', service: 'direction', category: 'direction' },
  { code: 'directeur_general', name: 'Directeur général', service: 'direction', category: 'direction' },
  { code: 'directeur_etabl', name: 'Directeur de l’établissement', service: 'direction', category: 'direction' },
  { code: 'directeur_adj', name: 'Directeur adjoint', service: 'direction', category: 'direction' },
  { code: 'directeur_etudes', name: 'Directeur des études', service: 'etudes', category: 'direction' },
  { code: 'directeur_pedag', name: 'Directeur pédagogique', service: 'pedagogie', category: 'direction' },
  { code: 'directeur_admin', name: 'Directeur administratif', service: 'administration', category: 'direction' },
  { code: 'directeur_fin', name: 'Directeur financier', service: 'finance', category: 'direction' },
  { code: 'resp_admin', name: 'Responsable administratif', service: 'administration', category: 'administration' },
  { code: 'resp_rh', name: 'Responsable des ressources humaines', service: 'rh', category: 'rh' },
  { code: 'conseiller_pedag', name: 'Conseiller pédagogique', service: 'pedagogie', category: 'pedagogie' },
  { code: 'assistant_direction', name: 'Assistant(e) de direction', service: 'direction', category: 'administration' },
  // Scolarité
  { code: 'resp_scolarite', name: 'Responsable de la scolarité', service: 'scolarite', category: 'scolarite' },
  { code: 'agent_scolarite', name: 'Agent de scolarité', service: 'scolarite', category: 'scolarite' },
  { code: 'assistant_scolarite', name: 'Assistant(e) de scolarité', service: 'scolarite', category: 'scolarite' },
  { code: 'secretaire_scolarite', name: 'Secrétaire de scolarité', service: 'scolarite', category: 'scolarite' },
  { code: 'resp_inscriptions', name: 'Responsable des inscriptions', service: 'scolarite', category: 'scolarite' },
  { code: 'agent_inscriptions', name: 'Agent des inscriptions', service: 'scolarite', category: 'scolarite' },
  { code: 'resp_dossiers', name: 'Responsable des dossiers scolaires', service: 'scolarite', category: 'scolarite' },
  { code: 'agent_administratif', name: 'Agent administratif', service: 'administration', category: 'administration' },
  // Surveillance
  { code: 'surveillant_general', name: 'Surveillant général', service: 'surveillance', category: 'surveillance' },
  { code: 'surveillant_general_adj', name: 'Surveillant général adjoint', service: 'surveillance', category: 'surveillance' },
  { code: 'surveillant', name: 'Surveillant', service: 'surveillance', category: 'surveillance' },
  { code: 'assistant_surveillant', name: 'Assistant surveillant', service: 'surveillance', category: 'surveillance' },
  { code: 'resp_discipline', name: 'Responsable de discipline', service: 'discipline', category: 'surveillance' },
  { code: 'educateur', name: 'Éducateur / Éducatrice', service: 'vie_scolaire', category: 'surveillance' },
  { code: 'resp_vie_scolaire', name: 'Responsable de la vie scolaire', service: 'vie_scolaire', category: 'surveillance' },
  { code: 'conseiller_education', name: 'Conseiller d’éducation', service: 'vie_scolaire', category: 'surveillance' },
  // Enseignement
  { code: 'enseignant', name: 'Enseignant', service: 'pedagogie', category: 'enseignement', is_teaching: true },
  { code: 'professeur', name: 'Professeur', service: 'pedagogie', category: 'enseignement', is_teaching: true },
  { code: 'prof_principal', name: 'Professeur principal', service: 'pedagogie', category: 'enseignement', is_teaching: true },
  { code: 'enseignant_titulaire', name: 'Enseignant titulaire', service: 'pedagogie', category: 'enseignement', is_teaching: true },
  { code: 'enseignant_vacataire', name: 'Enseignant vacataire', service: 'pedagogie', category: 'enseignement', is_teaching: true },
  { code: 'enseignant_contractuel', name: 'Enseignant contractuel', service: 'pedagogie', category: 'enseignement', is_teaching: true },
  { code: 'assistant_enseignant', name: 'Assistant enseignant', service: 'pedagogie', category: 'enseignement', is_teaching: true },
  { code: 'chef_departement', name: 'Chef de département', service: 'pedagogie', category: 'enseignement', is_teaching: true },
  { code: 'coordinateur_pedag', name: 'Coordinateur pédagogique', service: 'pedagogie', category: 'enseignement', is_teaching: true },
  { code: 'resp_matiere', name: 'Responsable de matière', service: 'pedagogie', category: 'enseignement', is_teaching: true },
  // Finance
  { code: 'resp_financier', name: 'Responsable financier', service: 'finance', category: 'finance' },
  { code: 'comptable', name: 'Comptable', service: 'finance', category: 'finance' },
  { code: 'assistant_comptable', name: 'Assistant comptable', service: 'finance', category: 'finance' },
  { code: 'caissier', name: 'Caissier / Caissière', service: 'caisse', category: 'finance' },
  { code: 'agent_caisse', name: 'Agent de caisse', service: 'caisse', category: 'finance' },
  { code: 'resp_paiements', name: 'Responsable des paiements', service: 'caisse', category: 'finance' },
  { code: 'agent_recouvrement', name: 'Agent de recouvrement', service: 'finance', category: 'finance' },
  { code: 'controleur_fin', name: 'Contrôleur financier', service: 'finance', category: 'finance' },
  // RH
  { code: 'resp_rh_principal', name: 'Responsable RH', service: 'rh', category: 'rh' },
  { code: 'assistant_rh', name: 'Assistant RH', service: 'rh', category: 'rh' },
  { code: 'gestionnaire_personnel', name: 'Gestionnaire du personnel', service: 'rh', category: 'rh' },
  // Psychologie
  { code: 'psychologue', name: 'Psychologue scolaire', service: 'orientation', category: 'orientation' },
  { code: 'conseiller_orientation', name: 'Conseiller d’orientation', service: 'orientation', category: 'orientation' },
  { code: 'assistant_social', name: 'Assistant social', service: 'orientation', category: 'orientation' },
  // Santé
  { code: 'medecine_scolaire', name: 'Médecin scolaire', service: 'sante', category: 'sante' },
  { code: 'infirmier', name: 'Infirmier / Infirmière scolaire', service: 'sante', category: 'sante' },
  // Bibliothèque
  { code: 'bibliothecaire', name: 'Bibliothécaire', service: 'bibliotheque', category: 'bibliotheque' },
  { code: 'resp_bibliotheque', name: 'Responsable bibliothèque', service: 'bibliotheque', category: 'bibliotheque' },
  { code: 'documentaliste', name: 'Documentaliste', service: 'bibliotheque', category: 'bibliotheque' },
  // Informatique
  { code: 'resp_info', name: 'Responsable informatique', service: 'informatique', category: 'informatique' },
  { code: 'admin_info', name: 'Administrateur informatique', service: 'informatique', category: 'informatique' },
  { code: 'technicien_info', name: 'Technicien informatique', service: 'informatique', category: 'informatique' },
  { code: 'support_info', name: 'Support technique', service: 'informatique', category: 'informatique' },
  // Logistique
  { code: 'resp_logistique', name: 'Responsable logistique', service: 'logistique', category: 'logistique' },
  { code: 'agent_logistique', name: 'Agent logistique', service: 'logistique', category: 'logistique' },
  { code: 'resp_maintenance', name: 'Responsable maintenance', service: 'maintenance', category: 'logistique' },
  { code: 'technicien_maintenance', name: 'Technicien maintenance', service: 'maintenance', category: 'logistique' },
  { code: 'agent_entretien', name: 'Agent d’entretien', service: 'entretien', category: 'logistique' },
  { code: 'gardien', name: 'Gardien', service: 'securite', category: 'logistique' },
  { code: 'agent_securite', name: 'Agent de sécurité', service: 'securite', category: 'logistique' },
  // Transport
  { code: 'resp_transport', name: 'Responsable transport', service: 'transport', category: 'transport' },
  { code: 'chauffeur', name: 'Chauffeur', service: 'transport', category: 'transport' },
  { code: 'assistant_transport', name: 'Assistant transport', service: 'transport', category: 'transport' },
  // Cantine
  { code: 'resp_cantine', name: 'Responsable cantine', service: 'cantine', category: 'cantine' },
  { code: 'cuisinier', name: 'Cuisinier / Cuisinière', service: 'cantine', category: 'cantine' },
  { code: 'agent_cantine', name: 'Agent de cantine', service: 'cantine', category: 'cantine' },
  // Communication
  { code: 'resp_communication', name: 'Responsable communication', service: 'communication', category: 'communication' },
  { code: 'charge_communication', name: 'Chargé de communication', service: 'communication', category: 'communication' },
  { code: 'community_manager', name: 'Community manager', service: 'communication', category: 'communication' },
  { code: 'resp_relations_parents', name: 'Responsable relations parents', service: 'communication', category: 'communication' },
  // Parents & Élèves
  { code: 'parent', name: 'Parent', service: 'scolarite', category: 'parent' },
  { code: 'tuteur', name: 'Tuteur / Responsable légal', service: 'scolarite', category: 'parent' },
  { code: 'eleve', name: 'Élève', service: 'pedagogie', category: 'eleve' },
  { code: 'etudiant', name: 'Étudiant', service: 'pedagogie', category: 'eleve' },
]

// ============================================================
// ROLE DEFINITIONS with default permission templates
// ============================================================
export type RoleTemplate = {
  code: string; name: string; service: string; access_level: number
  description: string
  permissions: Partial<Record<ModuleKey, PermissionAction[]>>
}

const ALL_ACTIONS_LIST: PermissionAction[] = ['view','add','edit','delete','validate','approve','print','download','export','cancel','refund','assign','reports']

export const ROLE_TEMPLATES: RoleTemplate[] = [
  {
    code: 'owner', name: 'Propriétaire / Administrateur principal', service: 'direction', access_level: 100,
    description: 'Tous les droits sur l\'ensemble du système',
    permissions: Object.fromEntries(ALL_MODULES.map(m => [m.key, ALL_ACTIONS_LIST])) as any,
  },
  {
    code: 'director_general', name: 'Directeur général', service: 'direction', access_level: 95,
    description: 'Supervision globale de l\'établissement',
    permissions: Object.fromEntries(ALL_MODULES.map(m => [m.key, ['view','add','edit','delete','validate','approve','print','export','assign','reports']])) as any,
  },
  {
    code: 'director', name: 'Directeur de l\'établissement', service: 'direction', access_level: 90,
    description: 'Direction de l\'établissement',
    permissions: Object.fromEntries(ALL_MODULES.map(m => [m.key, ['view','add','edit','validate','approve','print','export','assign','reports']])) as any,
  },
  {
    code: 'director_deputy', name: 'Directeur adjoint', service: 'direction', access_level: 85,
    description: 'Adjoints à la direction',
    permissions: Object.fromEntries(ALL_MODULES.filter(m => !['settings','members'].includes(m.key)).map(m => [m.key, ['view','add','edit','validate','print','export','reports']])) as any,
  },
  {
    code: 'director_studies', name: 'Directeur des études', service: 'etudes', access_level: 85,
    description: 'Gestion pédagogique: enseignants, matières, emplois du temps, examens',
    permissions: {
      dashboard: ['view','reports'], students: ['view','edit'], higher_students: ['view','edit'],
      teachers: ['view','add','edit','assign'], classes: ['view','add','edit'], subjects: ['view','add','edit'],
      schedule: ['view','add','edit','assign'], grades: ['view','validate','reports'], higher_grades: ['view','validate','reports'],
      reports: ['view','print'], higher_transcripts: ['view','print'], attendance: ['view','reports'],
      higher_attendance: ['view','reports'], teacher_schedule: ['view','add','edit','assign'],
      teacher_attendance: ['view','validate'], teacher_payroll: ['view'], enrollments: ['view','edit'],
      discipline: ['view','reports'], members: ['view'],
    } as any,
  },
  {
    code: 'director_pedag', name: 'Directeur pédagogique', service: 'pedagogie', access_level: 80,
    description: 'Coordination pédagogique',
    permissions: {
      dashboard: ['view'], students: ['view'], higher_students: ['view'], teachers: ['view','add','edit','assign'],
      classes: ['view','add','edit'], subjects: ['view','add','edit'], schedule: ['view','add','edit'],
      grades: ['view','validate','reports'], higher_grades: ['view','validate'], reports: ['view','print'],
      attendance: ['view','reports'], teacher_schedule: ['view','edit'], enrollments: ['view'],
    } as any,
  },
  {
    code: 'director_admin', name: 'Directeur administratif', service: 'administration', access_level: 80,
    description: 'Gestion administrative',
    permissions: {
      dashboard: ['view'], students: ['view','add','edit'], higher_students: ['view','add','edit'],
      enrollments: ['view','add','edit','validate'], guardians: ['view','add','edit'],
      classes: ['view'], members: ['view','add','edit'], staff: ['view','add','edit'],
      messages: ['view','add'], documents: ['view','print','download'], activity_log: ['view','reports'],
    } as any,
  },
  {
    code: 'director_fin', name: 'Directeur financier', service: 'finance', access_level: 85,
    description: 'Supervision financière',
    permissions: {
      dashboard: ['view'], payments: ['view','add','edit','validate','export','refund'], fee_types: ['view','add','edit'],
      invoices: ['view','add','edit','validate','print','export'], unpaid: ['view','add','edit','export'],
      expenses: ['view','add','edit','validate','export'], financial_report: ['view','export','reports'],
      students: ['view'], higher_students: ['view'], activity_log: ['view'],
    } as any,
  },
  {
    code: 'resp_scolarite', name: 'Responsable de la scolarité', service: 'scolarite', access_level: 60,
    description: 'Gestion des inscriptions, dossiers et documents scolaires',
    permissions: {
      dashboard: ['view'], students: ['view','add','edit','print','export'], higher_students: ['view','add','edit','print'],
      enrollments: ['view','add','edit','validate','print'], guardians: ['view','add','edit'],
      classes: ['view'], documents: ['view','print','download'], messages: ['view','add'],
    } as any,
  },
  {
    code: 'agent_scolarite', name: 'Agent de scolarité', service: 'scolarite', access_level: 40,
    description: 'Gestion des dossiers élèves et inscriptions',
    permissions: {
      dashboard: ['view'], students: ['view','add','edit','print'], higher_students: ['view','add','edit'],
      enrollments: ['view','add','edit'], guardians: ['view','add','edit'], classes: ['view'],
      documents: ['view','print'],
    } as any,
  },
  {
    code: 'surveillant_general', name: 'Surveillant général', service: 'surveillance', access_level: 70,
    description: 'Responsable de la surveillance générale et de la discipline',
    permissions: {
      dashboard: ['view'], students: ['view'], higher_students: ['view'], attendance: ['view','add','edit','reports'],
      higher_attendance: ['view','add','edit'], surveillance: ['view','add','edit','assign'],
      surveillance_reports: ['view','add','edit','validate','print','export'],
      surveillance_planning: ['view','add','edit','assign'], discipline: ['view','add','edit','validate','print','export'],
      classes: ['view'], messages: ['view','add'], schedule: ['view'], activity_log: ['view'],
    } as any,
  },
  {
    code: 'surveillant', name: 'Surveillant', service: 'surveillance', access_level: 30,
    description: 'Surveillance des élèves',
    permissions: {
      dashboard: ['view'], students: ['view'], attendance: ['view','add','edit'],
      surveillance: ['view'], surveillance_reports: ['view','add'], discipline: ['view','add'],
      classes: ['view'],
    } as any,
  },
  {
    code: 'enseignant', name: 'Enseignant', service: 'pedagogie', access_level: 35,
    description: 'Enseignement: classes, notes, présences, cahier de textes',
    permissions: {
      dashboard: ['view'], students: ['view'], classes: ['view'], subjects: ['view'],
      grades: ['view','add','edit'], attendance: ['view','add','edit'], schedule: ['view'],
      messages: ['view','add'], documents: ['view','print'], reports: ['view','print'],
      teacher_schedule: ['view'], teacher_attendance: ['view'],
    } as any,
  },
  {
    code: 'prof_principal', name: 'Professeur principal', service: 'pedagogie', access_level: 40,
    description: 'Professeur principal avec accès aux bulletins et conseils de classe',
    permissions: {
      dashboard: ['view'], students: ['view','edit'], classes: ['view'], subjects: ['view'],
      grades: ['view','add','edit','validate'], attendance: ['view','add','edit','reports'],
      schedule: ['view'], messages: ['view','add'], documents: ['view','print'],
      reports: ['view','print'], teacher_schedule: ['view'], discipline: ['view','add'],
    } as any,
  },
  {
    code: 'comptable', name: 'Comptable', service: 'finance', access_level: 55,
    description: 'Gestion comptable: paiements, factures, dépenses',
    permissions: {
      dashboard: ['view'], payments: ['view','add','edit','print','export'], fee_types: ['view','add','edit'],
      invoices: ['view','add','edit','print','export'], unpaid: ['view','add','edit','export'],
      expenses: ['view','add','edit','export'], financial_report: ['view','export'],
      students: ['view'], higher_students: ['view'],
    } as any,
  },
  {
    code: 'caissier', name: 'Caissier / Caissière', service: 'caisse', access_level: 35,
    description: 'Encaissements et reçus',
    permissions: {
      dashboard: ['view'], payments: ['view','add','print'], invoices: ['view','add','print'],
      students: ['view'],
    } as any,
  },
  {
    code: 'resp_rh', name: 'Responsable RH', service: 'rh', access_level: 60,
    description: 'Gestion du personnel, contrats, affectations',
    permissions: {
      dashboard: ['view'], staff: ['view','add','edit','delete','export'], teachers: ['view','add','edit'],
      teacher_attendance: ['view','add','edit','validate'], teacher_payroll: ['view','add','edit','validate'],
      teacher_schedule: ['view','add','edit'], members: ['view','add','edit'], activity_log: ['view'],
    } as any,
  },
  {
    code: 'parent', name: 'Parent', service: 'scolarite', access_level: 10,
    description: 'Consultation des informations de ses enfants uniquement',
    permissions: {
      dashboard: ['view'], students: ['view'], grades: ['view'], reports: ['view','download'],
      attendance: ['view'], schedule: ['view'], messages: ['view','add'],
      payments: ['view'], invoices: ['view'],
    } as any,
  },
  {
    code: 'eleve', name: 'Élève / Étudiant', service: 'pedagogie', access_level: 5,
    description: 'Accès limité à ses propres informations',
    permissions: {
      dashboard: ['view'], schedule: ['view'], grades: ['view'], reports: ['view'],
      attendance: ['view'], messages: ['view'],
    } as any,
  },
  {
    code: 'bibliothecaire', name: 'Bibliothécaire', service: 'bibliotheque', access_level: 30,
    description: 'Gestion de la bibliothèque',
    permissions: {
      dashboard: ['view'], library: ['view','add','edit','export'], students: ['view'],
    } as any,
  },
  {
    code: 'infirmier', name: 'Infirmier(ère) scolaire', service: 'sante', access_level: 30,
    description: 'Santé scolaire',
    permissions: {
      dashboard: ['view'], infirmary: ['view','add','edit','export'], students: ['view'],
    } as any,
  },
  {
    code: 'resp_transport', name: 'Responsable transport', service: 'transport', access_level: 40,
    description: 'Gestion du transport scolaire',
    permissions: {
      dashboard: ['view'], transport: ['view','add','edit','export'], students: ['view'],
    } as any,
  },
  {
    code: 'resp_cantine', name: 'Responsable cantine', service: 'cantine', access_level: 40,
    description: 'Gestion de la cantine',
    permissions: {
      dashboard: ['view'], canteen: ['view','add','edit','export'], students: ['view'],
    } as any,
  },
  {
    code: 'resp_info', name: 'Responsable informatique', service: 'informatique', access_level: 50,
    description: 'Support et maintenance informatique',
    permissions: {
      dashboard: ['view'], members: ['view'], settings: ['view'], activity_log: ['view'],
    } as any,
  },
  {
    code: 'psychologue', name: 'Psychologue scolaire', service: 'orientation', access_level: 35,
    description: 'Accompagnement psychologique',
    permissions: {
      dashboard: ['view'], students: ['view'], infirmary: ['view','add','edit'],
    } as any,
  },
]

// ============================================================
// Helper: get permission for a module
// ============================================================
export function hasPermission(
  perms: Partial<Record<ModuleKey, PermissionAction[]>>,
  module: ModuleKey,
  action: PermissionAction
): boolean {
  const actions = perms[module]
  if (!actions) return false
  return actions.includes(action)
}

export function canAccessModule(
  perms: Partial<Record<ModuleKey, PermissionAction[]>>,
  module: ModuleKey
): boolean {
  const actions = perms[module]
  return !!actions && actions.length > 0
}

// Legacy compatibility: map old role strings to module access
export function legacyRoleToPerms(role: string): Partial<Record<ModuleKey, PermissionAction[]>> {
  const template = ROLE_TEMPLATES.find(r => {
    if (role === 'school_admin') return r.code === 'owner'
    if (role === 'director') return r.code === 'director'
    if (role === 'secretary') return r.code === 'resp_scolarite'
    if (role === 'accountant') return r.code === 'comptable'
    if (role === 'teacher') return r.code === 'enseignant'
    if (role === 'parent') return r.code === 'parent'
    return false
  })
  return template?.permissions ?? {}
}

export const STATUS_LABELS: Record<string, string> = {
  pending: 'Invitation en attente',
  active: 'Actif',
  inactive: 'Inactif',
  suspended: 'Suspendu',
  archived: 'Archivé',
}

export const STATUS_TONES: Record<string, string> = {
  pending: 'bg-warning-100 text-warning-700',
  active: 'bg-success-100 text-success-700',
  inactive: 'bg-slate-100 text-slate-600',
  suspended: 'bg-danger-100 text-danger-700',
  archived: 'bg-slate-100 text-slate-400',
}

export const REPORT_TYPES: { key: string; label: string }[] = [
  { key: 'daily', label: 'Rapport journalier' },
  { key: 'weekly', label: 'Rapport hebdomadaire' },
  { key: 'monthly', label: 'Rapport mensuel' },
  { key: 'incident', label: "Rapport d'incident" },
  { key: 'disciplinary', label: 'Rapport disciplinaire' },
  { key: 'absence', label: "Rapport d'absence" },
  { key: 'late', label: 'Rapport de retard' },
  { key: 'general', label: 'Rapport général de surveillance' },
]

export const REPORT_STATUS_LABELS: Record<string, string> = {
  draft: 'Brouillon',
  submitted: 'Soumis',
  validated: 'Validé',
  archived: 'Archivé',
}

export const REPORT_STATUS_TONES: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-600',
  submitted: 'bg-info-100 text-info-700',
  validated: 'bg-success-100 text-success-700',
  archived: 'bg-slate-100 text-slate-400',
}
