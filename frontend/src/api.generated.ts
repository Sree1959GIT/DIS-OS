// Generated from backend/tests/openapi.json. Do not edit manually.
export interface paths {
  '/api/audit': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Audit */
    get: operations['audit_api_audit_get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Cases */
    get: operations['cases_api_cases_get'];
    put?: never;
    /** Create Case */
    post: operations['create_case_api_cases_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Case Workspace */
    get: operations['case_workspace_api_cases__case_id__get'];
    /** Update Case */
    put: operations['update_case_api_cases__case_id__put'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/audit': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Case Audit */
    get: operations['case_audit_api_cases__case_id__audit_get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/calculations': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Calculations */
    get: operations['calculations_api_cases__case_id__calculations_get'];
    put?: never;
    /** Run */
    post: operations['run_api_cases__case_id__calculations_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/calculations/{result_id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Result */
    get: operations['result_api_cases__case_id__calculations__result_id__get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/calculations/{result_id}/evidence/{record_id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Evidence */
    get: operations['evidence_api_cases__case_id__calculations__result_id__evidence__record_id__get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/claims': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Claim */
    post: operations['claim_api_cases__case_id__claims_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/claims/{claim_id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Get Claim */
    get: operations['get_claim_api_cases__case_id__claims__claim_id__get'];
    /** Update Claim */
    put: operations['update_claim_api_cases__case_id__claims__claim_id__put'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/claims/{claim_id}/evidence/{record_id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Inspect Evidence */
    get: operations['inspect_evidence_api_cases__case_id__claims__claim_id__evidence__record_id__get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/excerpts': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Excerpt */
    post: operations['excerpt_api_cases__case_id__excerpts_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/memory/{record_id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Memory */
    get: operations['memory_api_cases__case_id__memory__record_id__get'];
    /** Update Memory */
    put: operations['update_memory_api_cases__case_id__memory__record_id__put'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/memory/{record_id}/transitions': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Transition */
    post: operations['transition_api_cases__case_id__memory__record_id__transitions_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/quantitative-inputs': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Inputs */
    get: operations['inputs_api_cases__case_id__quantitative_inputs_get'];
    put?: never;
    /** Create Input */
    post: operations['create_input_api_cases__case_id__quantitative_inputs_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/quantitative-inputs/{record_id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Input Version */
    get: operations['input_version_api_cases__case_id__quantitative_inputs__record_id__get'];
    /** Revise Input */
    put: operations['revise_input_api_cases__case_id__quantitative_inputs__record_id__put'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/sources': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Source */
    post: operations['source_api_cases__case_id__sources_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/context-registry': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Registry */
    get: operations['registry_api_context_registry_get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/context-registry/{record_id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Context Record */
    get: operations['context_record_api_context_registry__record_id__get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/health': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Health */
    get: operations['health_api_health_get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/version': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Version */
    get: operations['version_api_version_get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/workspace': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Workspace */
    get: operations['workspace_api_workspace_get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
}
export type webhooks = Record<string, never>;
export interface components {
  schemas: {
    /**
     * AccessClass
     * @enum {string}
     */
    AccessClass: 'internal' | 'restricted';
    /** Approval */
    Approval: {
      /**
       * Approved At
       * Format: date-time
       */
      approved_at: string;
      /**
       * Approved By
       * Format: uuid
       */
      approved_by: string;
      /** Policy Version */
      policy_version: string;
    };
    /** @enum {string} */
    AuditAction:
      | 'demo_seeded'
      | 'registry_read'
      | 'record_read'
      | 'audit_read'
      | 'access_denied'
      | 'case_created'
      | 'case_updated'
      | 'case_read'
      | 'source_added'
      | 'excerpt_added'
      | 'memory_updated'
      | 'lifecycle_changed'
      | 'claim_added'
      | 'claim_updated'
      | 'quantitative_input_created'
      | 'quantitative_input_revised'
      | 'calculation_run'
      | 'calculation_read';
    /** AuditEvent */
    AuditEvent: {
      action: components['schemas']['AuditAction'];
      /**
       * Actor Id
       * Format: uuid
       */
      actor_id: string;
      /** Case Id */
      case_id?: string | null;
      evidence_change?: components['schemas']['ClaimEvidenceChange'] | null;
      from_lifecycle?: components['schemas']['Lifecycle'] | null;
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Occurred At
       * Format: date-time
       */
      occurred_at: string;
      /**
       * Outcome
       * @enum {string}
       */
      outcome: 'allowed' | 'denied';
      /**
       * Policy Version
       * @default business-1.0
       * @enum {string}
       */
      policy_version: 'business-1.0' | 'business-1.1' | 'business-1.2';
      /** Previous Version */
      previous_version?: number | null;
      /** Reason */
      reason?: string | null;
      /** Resource Id */
      resource_id?: string | null;
      /** Resource Version */
      resource_version?: number | null;
      /**
       * Schema Version
       * @default 1.0
       * @constant
       */
      schema_version: '1.0';
      /**
       * Tenant Id
       * Format: uuid
       */
      tenant_id: string;
      to_lifecycle?: components['schemas']['Lifecycle'] | null;
      /**
       * Workspace Id
       * Format: uuid
       */
      workspace_id: string;
    };
    /**
     * Authority
     * @enum {string}
     */
    Authority: 'unverified' | 'reviewed' | 'authoritative';
    /** BayesianSpec */
    BayesianSpec: {
      /** Alpha */
      alpha?: string | null;
      /** Beta */
      beta?: string | null;
      context: components['schemas']['Units'];
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      engine: 'bayesian';
      /** Likelihood If False */
      likelihood_if_false?: string | null;
      /** Likelihood If True */
      likelihood_if_true?: string | null;
      /**
       * Model
       * @enum {string}
       */
      model: 'binary_likelihood' | 'beta_binomial';
      /** Prior */
      prior?: string | null;
      /** Successes */
      successes?: number | null;
      /** Trials */
      trials?: number | null;
    };
    /** CalculationResult */
    CalculationResult: {
      /**
       * Actor Id
       * Format: uuid
       */
      actor_id: string;
      /**
       * Audit Event Id
       * Format: uuid
       */
      audit_event_id: string;
      /**
       * Case Id
       * Format: uuid
       */
      case_id: string;
      case_reference: components['schemas']['EvidenceReference'];
      /**
       * Created At
       * Format: date-time
       */
      created_at: string;
      /**
       * Domain
       * @default quantitative_lineage
       * @constant
       */
      domain: 'quantitative_lineage';
      /** Evidence Snapshots */
      evidence_snapshots: components['schemas']['LinkedEvidenceView'][];
      /**
       * Factual Support Eligible
       * @default false
       * @constant
       */
      factual_support_eligible: false;
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Illustrative
       * @default true
       * @constant
       */
      illustrative: true;
      input_reference: components['schemas']['EvidenceReference'];
      input_snapshot: components['schemas']['QuantitativeInput'];
      output: components['schemas']['EngineOutput'];
      reproducibility: components['schemas']['Reproducibility'];
      /**
       * Schema Version
       * @default 2.0
       * @constant
       */
      schema_version: '2.0';
      /**
       * Tenant Id
       * Format: uuid
       */
      tenant_id: string;
      /**
       * Version
       * @default 1
       * @constant
       */
      version: 1;
      /**
       * Workspace Id
       * Format: uuid
       */
      workspace_id: string;
    };
    /** CalculationRun */
    CalculationRun: {
      input: components['schemas']['EvidenceReference'];
      /** Reason */
      reason: string;
    };
    /** CalculationSummary */
    CalculationSummary: {
      /**
       * Created At
       * Format: date-time
       */
      created_at: string;
      /** Engine */
      engine: string;
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Illustrative
       * @default true
       * @constant
       */
      illustrative: true;
      input_reference: components['schemas']['EvidenceReference'];
      /** Metrics */
      metrics: components['schemas']['Metric'][];
      /** Title */
      title: string;
    };
    /** CaseApproval */
    CaseApproval: {
      /**
       * Approved At
       * Format: date-time
       */
      approved_at: string;
      /**
       * Approved By
       * Format: uuid
       */
      approved_by: string;
      /**
       * Case Id
       * Format: uuid
       */
      case_id: string;
      /** Policy Version */
      policy_version: string;
      /**
       * Record Id
       * Format: uuid
       */
      record_id: string;
      /** Record Version */
      record_version: number;
    };
    /** CaseClaim */
    CaseClaim: {
      /** Audit Event Ids */
      audit_event_ids: string[];
      /**
       * Case Id
       * Format: uuid
       */
      case_id: string;
      /**
       * Created At
       * Format: date-time
       */
      created_at: string;
      /**
       * Evidence
       * @default []
       */
      evidence: components['schemas']['EvidenceReference'][];
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Kind
       * @enum {string}
       */
      kind: 'assumption' | 'factual';
      /**
       * Owner Id
       * Format: uuid
       */
      owner_id: string;
      /**
       * Tenant Id
       * Format: uuid
       */
      tenant_id: string;
      /** Text */
      text: string;
      /** Version */
      version: number;
      /**
       * Workspace Id
       * Format: uuid
       */
      workspace_id: string;
    };
    /** CaseConsent */
    CaseConsent: {
      /**
       * Actor Id
       * Format: uuid
       */
      actor_id: string;
      /**
       * Basis
       * @enum {string}
       */
      basis: 'synthetic_demo' | 'user_supplied';
      /**
       * External Processing Allowed
       * @default false
       * @constant
       */
      external_processing_allowed: false;
      /** Purpose */
      purpose: string;
      /**
       * Recorded At
       * Format: date-time
       */
      recorded_at: string;
      /** Reference */
      reference: string;
    };
    /**
     * CaseError
     * @description Document both semantic workflow failures and FastAPI field diagnostics.
     */
    CaseError: {
      /** Detail */
      detail:
        | string
        | {
            [key: string]: unknown;
          }[];
    };
    /** CaseInput */
    CaseInput: {
      /** @default internal */
      access_class: components['schemas']['AccessClass'];
      /**
       * Constraints
       * @default []
       */
      constraints: string[];
      /**
       * Options
       * @default []
       */
      options: string[];
      /** Question */
      question: string;
      /** Title */
      title: string;
    };
    /** CaseMemory */
    CaseMemory: {
      access_class: components['schemas']['AccessClass'];
      /** Allowed Roles */
      allowed_roles: components['schemas']['Role'][];
      approval?: components['schemas']['CaseApproval'] | null;
      /** Audit Event Ids */
      audit_event_ids: string[];
      authority: components['schemas']['Authority'];
      /**
       * Case Id
       * Format: uuid
       */
      case_id: string;
      consent: components['schemas']['CaseConsent'];
      domain: components['schemas']['ContextDomain'];
      /**
       * Evidence Strength
       * @enum {string}
       */
      evidence_strength:
        'unassessed' | 'illustrative' | 'documented' | 'corroborated';
      /** Excerpt */
      excerpt?: string | null;
      freshness: components['schemas']['Freshness'];
      /**
       * Id
       * Format: uuid
       */
      id: string;
      lifecycle: components['schemas']['Lifecycle'];
      /** Locator */
      locator?: string | null;
      /**
       * Owner Id
       * Format: uuid
       */
      owner_id: string;
      /** Owner Name */
      owner_name: string;
      /**
       * Record Type
       * @enum {string}
       */
      record_type: 'source' | 'excerpt';
      /**
       * Related Record Ids
       * @default []
       */
      related_record_ids: string[];
      /**
       * Relationships
       * @default []
       */
      relationships: components['schemas']['Relationship'][];
      /** Retention Basis */
      retention_basis: string;
      /**
       * Schema Version
       * @default 1.0
       * @constant
       */
      schema_version: '1.0';
      source: components['schemas']['Source'];
      source_record?: components['schemas']['EvidenceReference'] | null;
      /**
       * Tenant Id
       * Format: uuid
       */
      tenant_id: string;
      /** Title */
      title: string;
      /** Version */
      version: number;
      /**
       * Workspace Id
       * Format: uuid
       */
      workspace_id: string;
    };
    /** CaseUpdate */
    CaseUpdate: {
      /** @default internal */
      access_class: components['schemas']['AccessClass'];
      /**
       * Constraints
       * @default []
       */
      constraints: string[];
      /** Expected Version */
      expected_version: number;
      /**
       * Options
       * @default []
       */
      options: string[];
      /** Question */
      question: string;
      /** Reason */
      reason: string;
      /** Title */
      title: string;
    };
    /** CaseWorkspace */
    CaseWorkspace: {
      /** Can Audit */
      can_audit: boolean;
      /** Can Edit */
      can_edit: boolean;
      case: components['schemas']['DecisionCase'];
      /** Claims */
      claims: components['schemas']['ClaimView'][];
      /** Memory */
      memory: components['schemas']['MemoryView'][];
      /** Missing Information */
      missing_information: string[];
      /**
       * Schema Version
       * @default 1.2
       * @constant
       */
      schema_version: '1.2';
    };
    /**
     * ClaimEvidenceChange
     * @description Explicit compare-and-replace of exact links, never a latest-version lookup.
     */
    ClaimEvidenceChange: {
      /** Previous */
      previous: components['schemas']['EvidenceReference'][];
      /** Replacement */
      replacement: components['schemas']['EvidenceReference'][];
    };
    /** ClaimInput */
    ClaimInput: {
      /**
       * Evidence
       * @default []
       */
      evidence: components['schemas']['EvidenceReference'][];
      /**
       * Kind
       * @enum {string}
       */
      kind: 'assumption' | 'factual';
      /** Text */
      text: string;
    };
    /**
     * ClaimUpdate
     * @description Omitted/null evidence_change retains all stored IDs and versions exactly.
     */
    ClaimUpdate: {
      evidence_change?: components['schemas']['ClaimEvidenceChange'] | null;
      /** Expected Version */
      expected_version: number;
      /**
       * Kind
       * @enum {string}
       */
      kind: 'assumption' | 'factual';
      /** Reason */
      reason: string;
      /** Text */
      text: string;
    };
    /** ClaimView */
    ClaimView: {
      claim: components['schemas']['CaseClaim'];
      /** Display Label */
      display_label: string;
      /** Factual Support Eligible */
      factual_support_eligible: boolean;
    };
    /** Consent */
    Consent: {
      /**
       * Basis
       * @enum {string}
       */
      basis: 'synthetic_demo' | 'user_supplied';
      /**
       * External Processing Allowed
       * @default false
       * @constant
       */
      external_processing_allowed: false;
      /** Purpose */
      purpose: string;
    };
    /**
     * ContextDomain
     * @enum {string}
     */
    ContextDomain:
      | 'case_context'
      | 'canonical_evidence'
      | 'quantitative_lineage'
      | 'domain_policy'
      | 'risk_dissent'
      | 'decision_outcome_history';
    /** ContextRecord */
    ContextRecord: {
      access_class: components['schemas']['AccessClass'];
      /** Allowed Roles */
      allowed_roles: components['schemas']['Role'][];
      approval?: components['schemas']['Approval'] | null;
      /** Audit Event Ids */
      audit_event_ids: string[];
      authority: components['schemas']['Authority'];
      consent: components['schemas']['Consent'];
      domain: components['schemas']['ContextDomain'];
      /**
       * Evidence Strength
       * @enum {string}
       */
      evidence_strength:
        'unassessed' | 'illustrative' | 'documented' | 'corroborated';
      freshness: components['schemas']['Freshness'];
      /**
       * Id
       * Format: uuid
       */
      id: string;
      lifecycle: components['schemas']['Lifecycle'];
      /**
       * Owner Id
       * Format: uuid
       */
      owner_id: string;
      /** Owner Name */
      owner_name: string;
      /**
       * Related Record Ids
       * @default []
       */
      related_record_ids: string[];
      /** Retention Basis */
      retention_basis: string;
      /**
       * Schema Version
       * @default 1.0
       * @constant
       */
      schema_version: '1.0';
      source: components['schemas']['Source'];
      /**
       * Tenant Id
       * Format: uuid
       */
      tenant_id: string;
      /** Title */
      title: string;
      /** Version */
      version: number;
      /**
       * Workspace Id
       * Format: uuid
       */
      workspace_id: string;
    };
    /** Criterion */
    Criterion: {
      /** Name */
      name: string;
      /** Weight */
      weight: string;
    };
    /** DecisionCase */
    DecisionCase: {
      /** @default internal */
      access_class: components['schemas']['AccessClass'];
      /** Allowed Roles */
      allowed_roles: components['schemas']['Role'][];
      /** Audit Event Ids */
      audit_event_ids: string[];
      /**
       * Constraints
       * @default []
       */
      constraints: string[];
      /**
       * Created At
       * Format: date-time
       */
      created_at: string;
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Options
       * @default []
       */
      options: string[];
      /**
       * Owner Id
       * Format: uuid
       */
      owner_id: string;
      /** Question */
      question: string;
      /**
       * Tenant Id
       * Format: uuid
       */
      tenant_id: string;
      /** Title */
      title: string;
      /**
       * Updated At
       * Format: date-time
       */
      updated_at: string;
      /** Version */
      version: number;
      /**
       * Workspace Id
       * Format: uuid
       */
      workspace_id: string;
    };
    /** DecisionNode */
    'DecisionNode-Input': {
      /**
       * Branches
       * @default []
       */
      branches: components['schemas']['TreeBranch-Input'][];
      /**
       * Kind
       * @enum {string}
       */
      kind: 'terminal' | 'chance' | 'decision';
      /** Name */
      name: string;
      payoff?: components['schemas']['Measure'] | null;
    };
    /** DecisionNode */
    'DecisionNode-Output': {
      /**
       * Branches
       * @default []
       */
      branches: components['schemas']['TreeBranch-Output'][];
      /**
       * Kind
       * @enum {string}
       */
      kind: 'terminal' | 'chance' | 'decision';
      /** Name */
      name: string;
      payoff?: components['schemas']['Measure'] | null;
    };
    /** EngineOutput */
    EngineOutput: {
      /** Details */
      details: components['schemas']['Metric'][];
      /** Metrics */
      metrics: components['schemas']['Metric'][];
      /** Sensitivity */
      sensitivity: string[];
      /** Warnings */
      warnings: string[];
      /** What Would Change */
      what_would_change: string[];
    };
    /** EvidenceReference */
    EvidenceReference: {
      /**
       * Record Id
       * Format: uuid
       */
      record_id: string;
      /** Version */
      version: number;
    };
    /** ExcerptInput */
    ExcerptInput: {
      /** @default internal */
      access_class: components['schemas']['AccessClass'];
      /** Excerpt */
      excerpt: string;
      /** Locator */
      locator: string;
      source_record: components['schemas']['EvidenceReference'];
      /** Title */
      title: string;
    };
    /** Freshness */
    Freshness: {
      /**
       * Created At
       * Format: date-time
       */
      created_at: string;
      /**
       * Effective At
       * Format: date-time
       */
      effective_at: string;
      /**
       * Expires At
       * Format: date-time
       */
      expires_at: string;
      /**
       * Review At
       * Format: date-time
       */
      review_at: string;
    };
    /** HealthResponse */
    HealthResponse: {
      /**
       * Mode
       * @default local_demo
       * @constant
       */
      mode: 'local_demo';
      /**
       * Status
       * @default ok
       * @constant
       */
      status: 'ok';
    };
    /** HTTPValidationError */
    HTTPValidationError: {
      /** Detail */
      detail?: components['schemas']['ValidationError'][];
    };
    /**
     * Lifecycle
     * @enum {string}
     */
    Lifecycle:
      'draft' | 'extracted' | 'validated' | 'canonical' | 'expired' | 'retired';
    /** LinkedEvidenceView */
    LinkedEvidenceView: {
      captured_source: components['schemas']['MemoryView'];
      /** Current Excerpt Version */
      current_excerpt_version: number;
      /** Current Source Version */
      current_source_version: number;
      excerpt: components['schemas']['MemoryView'];
    };
    /** Measure */
    Measure: {
      context: components['schemas']['Units'];
      /** Value */
      value: string;
    };
    /** MemoryUpdate */
    MemoryUpdate: {
      /** Excerpt */
      excerpt?: string | null;
      /** Expected Version */
      expected_version: number;
      /** Locator */
      locator?: string | null;
      /** Reason */
      reason: string;
      /**
       * Relationships
       * @default []
       */
      relationships: components['schemas']['Relationship'][];
      /** Title */
      title: string;
    };
    /** MemoryView */
    MemoryView: {
      /** Available Transitions */
      available_transitions: components['schemas']['Lifecycle'][];
      /**
       * Expiry Status
       * @enum {string}
       */
      expiry_status: 'not_due' | 'due';
      /** Factual Support Eligible */
      factual_support_eligible: boolean;
      /**
       * Freshness
       * @enum {string}
       */
      freshness: 'not_effective' | 'current' | 'review_due' | 'expired';
      /** Next Action */
      next_action: string;
      record: components['schemas']['CaseMemory'];
    };
    /** Metric */
    Metric: {
      /** Display */
      display: string;
      /** Name */
      name: string;
      /** Unit */
      unit: string;
      /** Value */
      value: string;
    };
    /** MonteCarloSpec */
    MonteCarloSpec: {
      context: components['schemas']['Units'];
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      engine: 'monte_carlo';
      /**
       * Model
       * @constant
       */
      model: 'independent_sum';
      /** Samples */
      samples: number;
      /** Seed */
      seed: number;
      /** Variables */
      variables: components['schemas']['RandomVariable'][];
    };
    /** QuantInputData */
    'QuantInputData-Input': {
      /** @default internal */
      access_class: components['schemas']['AccessClass'];
      /** Assumption Statement */
      assumption_statement: string;
      /**
       * Assumptions Acknowledged
       * @constant
       */
      assumptions_acknowledged: true;
      /**
       * Evidence
       * @default []
       */
      evidence: components['schemas']['EvidenceReference'][];
      /** Specification */
      specification:
        | components['schemas']['WeightedSpec']
        | components['schemas']['TreeSpec-Input']
        | components['schemas']['MonteCarloSpec']
        | components['schemas']['BayesianSpec'];
      /** Title */
      title: string;
    };
    /** QuantInputData */
    'QuantInputData-Output': {
      /** @default internal */
      access_class: components['schemas']['AccessClass'];
      /** Assumption Statement */
      assumption_statement: string;
      /**
       * Assumptions Acknowledged
       * @constant
       */
      assumptions_acknowledged: true;
      /**
       * Evidence
       * @default []
       */
      evidence: components['schemas']['EvidenceReference'][];
      /** Specification */
      specification:
        | components['schemas']['WeightedSpec']
        | components['schemas']['TreeSpec-Output']
        | components['schemas']['MonteCarloSpec']
        | components['schemas']['BayesianSpec'];
      /** Title */
      title: string;
    };
    /** QuantInputUpdate */
    QuantInputUpdate: {
      /** @default internal */
      access_class: components['schemas']['AccessClass'];
      /** Assumption Statement */
      assumption_statement: string;
      /**
       * Assumptions Acknowledged
       * @constant
       */
      assumptions_acknowledged: true;
      /** Evidence */
      evidence: components['schemas']['EvidenceReference'][];
      /** Expected Version */
      expected_version: number;
      /** Reason */
      reason: string;
      /** Specification */
      specification:
        | components['schemas']['WeightedSpec']
        | components['schemas']['TreeSpec-Input']
        | components['schemas']['MonteCarloSpec']
        | components['schemas']['BayesianSpec'];
      /** Title */
      title: string;
    };
    /** QuantitativeInput */
    QuantitativeInput: {
      access_class: components['schemas']['AccessClass'];
      /** Allowed Roles */
      allowed_roles: components['schemas']['Role'][];
      approval?: components['schemas']['Approval'] | null;
      /** Audit Event Ids */
      audit_event_ids: string[];
      authority: components['schemas']['Authority'];
      /**
       * Case Id
       * Format: uuid
       */
      case_id: string;
      case_snapshot: components['schemas']['DecisionCase'];
      consent: components['schemas']['CaseConsent'];
      data: components['schemas']['QuantInputData-Output'];
      /**
       * Domain
       * @default quantitative_lineage
       * @constant
       */
      domain: 'quantitative_lineage';
      /**
       * Evidence Strength
       * @enum {string}
       */
      evidence_strength:
        'unassessed' | 'illustrative' | 'documented' | 'corroborated';
      freshness: components['schemas']['Freshness'];
      /**
       * Id
       * Format: uuid
       */
      id: string;
      lifecycle: components['schemas']['Lifecycle'];
      /**
       * Owner Id
       * Format: uuid
       */
      owner_id: string;
      /** Owner Name */
      owner_name: string;
      /**
       * Record Type
       * @default quantitative_input
       * @constant
       */
      record_type: 'quantitative_input';
      /**
       * Related Record Ids
       * @default []
       */
      related_record_ids: string[];
      /** Retention Basis */
      retention_basis: string;
      /**
       * Revised At
       * Format: date-time
       */
      revised_at: string;
      /**
       * Schema Version
       * @default 1.0
       * @constant
       */
      schema_version: '1.0';
      source: components['schemas']['Source'];
      /**
       * Tenant Id
       * Format: uuid
       */
      tenant_id: string;
      /** Title */
      title: string;
      /** Version */
      version: number;
      /**
       * Workspace Id
       * Format: uuid
       */
      workspace_id: string;
    };
    /** RandomVariable */
    RandomVariable: {
      /** Coefficient */
      coefficient: string;
      /**
       * Distribution
       * @enum {string}
       */
      distribution: 'uniform' | 'triangular' | 'bernoulli';
      high: components['schemas']['Measure'];
      low: components['schemas']['Measure'];
      mode?: components['schemas']['Measure'] | null;
      /** Name */
      name: string;
      /** Probability */
      probability?: string | null;
    };
    /** RegistryResponse */
    RegistryResponse: {
      /** Records */
      records: components['schemas']['ContextRecord'][];
      /**
       * Schema Version
       * @default 1.0
       * @constant
       */
      schema_version: '1.0';
    };
    /** Relationship */
    Relationship: {
      /**
       * Record Id
       * Format: uuid
       */
      record_id: string;
      /**
       * Relation
       * @enum {string}
       */
      relation: 'supports' | 'supersedes' | 'derived_from' | 'contradicts';
      /** Version */
      version: number;
    };
    /** Reproducibility */
    Reproducibility: {
      /** Arithmetic */
      arithmetic: string;
      /** Configuration Sha256 */
      configuration_sha256: string;
      /**
       * Engine Version
       * @default 1.0
       * @enum {string}
       */
      engine_version: '1.0' | '1.1';
      /** Formula Version */
      formula_version: string;
      /** Library */
      library: string;
      /** Library Version */
      library_version: string;
      /** Percentile Method */
      percentile_method: string | null;
      /** Random Generator */
      random_generator: string | null;
      /** Runtime */
      runtime: string;
      /** Sample Count */
      sample_count: number | null;
      /**
       * Schema Version
       * @default 2.0
       * @constant
       */
      schema_version: '2.0';
      /** Seed */
      seed: number | null;
    };
    /**
     * Role
     * @enum {string}
     */
    Role: 'viewer' | 'analyst' | 'steward' | 'auditor';
    /** ScoredOption */
    ScoredOption: {
      /** Name */
      name: string;
      /** Scores */
      scores: string[];
    };
    /** Source */
    Source: {
      kind: components['schemas']['SourceKind'];
      /** Reference */
      reference: string;
      /** Title */
      title: string;
    };
    /** SourceInput */
    SourceInput: {
      /** @default internal */
      access_class: components['schemas']['AccessClass'];
      /** Consent Reference */
      consent_reference: string;
      /**
       * Expires At
       * Format: date-time
       */
      expires_at: string;
      /**
       * Kind
       * @default human
       * @enum {string}
       */
      kind: 'human' | 'synthetic';
      /** Reference */
      reference: string;
      /**
       * Review At
       * Format: date-time
       */
      review_at: string;
      /** Title */
      title: string;
    };
    /**
     * SourceKind
     * @enum {string}
     */
    SourceKind: 'human' | 'synthetic' | 'research' | 'agent';
    /** TransitionInput */
    TransitionInput: {
      /** Expected Version */
      expected_version: number;
      /** Reason */
      reason: string;
      target: components['schemas']['Lifecycle'];
    };
    /** TreeBranch */
    'TreeBranch-Input': {
      /** Label */
      label: string;
      node: components['schemas']['DecisionNode-Input'];
      /** Probability */
      probability?: string | null;
    };
    /** TreeBranch */
    'TreeBranch-Output': {
      /** Label */
      label: string;
      node: components['schemas']['DecisionNode-Output'];
      /** Probability */
      probability?: string | null;
    };
    /** TreeSpec */
    'TreeSpec-Input': {
      context: components['schemas']['Units'];
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      engine: 'decision_tree';
      root: components['schemas']['DecisionNode-Input'];
    };
    /** TreeSpec */
    'TreeSpec-Output': {
      context: components['schemas']['Units'];
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      engine: 'decision_tree';
      root: components['schemas']['DecisionNode-Output'];
    };
    /** Units */
    Units: {
      /** Currency */
      currency?: string | null;
      /** Horizon Months */
      horizon_months: number;
      /**
       * Unit
       * @enum {string}
       */
      unit: 'score' | 'currency' | 'count' | 'probability';
    };
    /** ValidationError */
    ValidationError: {
      /** Context */
      ctx?: Record<string, never>;
      /** Input */
      input?: unknown;
      /** Location */
      loc: (string | number)[];
      /** Message */
      msg: string;
      /** Error Type */
      type: string;
    };
    /** VersionResponse */
    VersionResponse: {
      /**
       * Api
       * @default 1
       * @constant
       */
      api: '1';
      /** Application */
      application: string;
      /**
       * Memory Schema
       * @default 1.0
       * @constant
       */
      memory_schema: '1.0';
    };
    /** WeightedSpec */
    WeightedSpec: {
      context: components['schemas']['Units'];
      /** Criteria */
      criteria: components['schemas']['Criterion'][];
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      engine: 'weighted';
      /**
       * Normalize Weights
       * @default false
       */
      normalize_weights: boolean;
      /** Options */
      options: components['schemas']['ScoredOption'][];
    };
    /** WorkspaceResponse */
    WorkspaceResponse: {
      /**
       * Demo
       * @default true
       * @constant
       */
      demo: true;
      /** Name */
      name: string;
      role: components['schemas']['Role'];
      /**
       * Tenant Id
       * Format: uuid
       */
      tenant_id: string;
      /**
       * Workspace Id
       * Format: uuid
       */
      workspace_id: string;
    };
  };
  responses: never;
  parameters: never;
  requestBodies: never;
  headers: never;
  pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
  audit_api_audit_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AuditEvent'][];
        };
      };
    };
  };
  cases_api_cases_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['DecisionCase'][];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  create_case_api_cases_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['CaseInput'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['DecisionCase'];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  case_workspace_api_cases__case_id__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseWorkspace'];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  update_case_api_cases__case_id__put: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['CaseUpdate'];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['DecisionCase'];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  case_audit_api_cases__case_id__audit_get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AuditEvent'][];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  calculations_api_cases__case_id__calculations_get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CalculationSummary'][];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  run_api_cases__case_id__calculations_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['CalculationRun'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CalculationResult'];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  result_api_cases__case_id__calculations__result_id__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
        result_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CalculationResult'];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  evidence_api_cases__case_id__calculations__result_id__evidence__record_id__get: {
    parameters: {
      query: {
        version: number;
      };
      header?: never;
      path: {
        case_id: string;
        record_id: string;
        result_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['LinkedEvidenceView'];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  claim_api_cases__case_id__claims_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ClaimInput'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ClaimView'];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  get_claim_api_cases__case_id__claims__claim_id__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
        claim_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ClaimView'];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  update_claim_api_cases__case_id__claims__claim_id__put: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
        claim_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ClaimUpdate'];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ClaimView'];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  inspect_evidence_api_cases__case_id__claims__claim_id__evidence__record_id__get: {
    parameters: {
      query: {
        version: number;
      };
      header?: never;
      path: {
        case_id: string;
        claim_id: string;
        record_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['LinkedEvidenceView'];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  excerpt_api_cases__case_id__excerpts_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ExcerptInput'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['MemoryView'];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  memory_api_cases__case_id__memory__record_id__get: {
    parameters: {
      query?: {
        version?: number | null;
      };
      header?: never;
      path: {
        case_id: string;
        record_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['MemoryView'];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  update_memory_api_cases__case_id__memory__record_id__put: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
        record_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['MemoryUpdate'];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['MemoryView'];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  transition_api_cases__case_id__memory__record_id__transitions_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
        record_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['TransitionInput'];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['MemoryView'];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  inputs_api_cases__case_id__quantitative_inputs_get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['QuantitativeInput'][];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  create_input_api_cases__case_id__quantitative_inputs_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['QuantInputData-Input'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['QuantitativeInput'];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  input_version_api_cases__case_id__quantitative_inputs__record_id__get: {
    parameters: {
      query?: {
        version?: number | null;
      };
      header?: never;
      path: {
        case_id: string;
        record_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['QuantitativeInput'];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  revise_input_api_cases__case_id__quantitative_inputs__record_id__put: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
        record_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['QuantInputUpdate'];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['QuantitativeInput'];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  source_api_cases__case_id__sources_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['SourceInput'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['MemoryView'];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CaseError'];
        };
      };
    };
  };
  registry_api_context_registry_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['RegistryResponse'];
        };
      };
    };
  };
  context_record_api_context_registry__record_id__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        record_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ContextRecord'];
        };
      };
      /** @description Validation Error */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['HTTPValidationError'];
        };
      };
    };
  };
  health_api_health_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['HealthResponse'];
        };
      };
    };
  };
  version_api_version_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['VersionResponse'];
        };
      };
    };
  };
  workspace_api_workspace_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['WorkspaceResponse'];
        };
      };
    };
  };
}
