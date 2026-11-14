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
      | 'access_denied';
    /** AuditEvent */
    AuditEvent: {
      action: components['schemas']['AuditAction'];
      /**
       * Actor Id
       * Format: uuid
       */
      actor_id: string;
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
       * @constant
       */
      policy_version: 'business-1.0';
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
    /**
     * Role
     * @enum {string}
     */
    Role: 'viewer' | 'analyst' | 'steward' | 'auditor';
    /** Source */
    Source: {
      kind: components['schemas']['SourceKind'];
      /** Reference */
      reference: string;
      /** Title */
      title: string;
    };
    /**
     * SourceKind
     * @enum {string}
     */
    SourceKind: 'human' | 'synthetic' | 'research' | 'agent';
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
