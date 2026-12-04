// Generated from backend/tests/openapi.json. Do not edit manually.
export interface paths {
  '/api/advisor/plans': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Listing */
    get: operations['listing_api_advisor_plans_get'];
    put?: never;
    /** Create */
    post: operations['create_api_advisor_plans_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/advisor/plans/{plan_id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Get */
    get: operations['get_api_advisor_plans__plan_id__get'];
    /** Revise */
    put: operations['revise_api_advisor_plans__plan_id__put'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/advisor/plans/{plan_id}/approval': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Approve */
    post: operations['approve_api_advisor_plans__plan_id__approval_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/advisor/preview': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Preview */
    post: operations['preview_api_advisor_preview_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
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
  '/api/auth/login': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Login
     * @description Local fictional authenticated mode only, except session mode discovery. Mutations additionally require the exact configured Origin and JSON. Management needs an explicit fixture capability and recent authentication. Demo mode does not accept authenticated operations.
     */
    post: operations['login_api_auth_login_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/auth/logout': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Logout
     * @description Local fictional authenticated mode only, except session mode discovery. Mutations additionally require the exact configured Origin and JSON. Management needs an explicit fixture capability and recent authentication. Demo mode does not accept authenticated operations.
     */
    post: operations['logout_api_auth_logout_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/auth/logout-all': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Logout All
     * @description Local fictional authenticated mode only, except session mode discovery. Mutations additionally require the exact configured Origin and JSON. Management needs an explicit fixture capability and recent authentication. Demo mode does not accept authenticated operations.
     */
    post: operations['logout_all_api_auth_logout_all_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/auth/management': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Management
     * @description Local fictional authenticated mode only, except session mode discovery. Mutations additionally require the exact configured Origin and JSON. Management needs an explicit fixture capability and recent authentication. Demo mode does not accept authenticated operations.
     */
    get: operations['management_api_auth_management_get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/auth/memberships': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Membership
     * @description Local fictional authenticated mode only, except session mode discovery. Mutations additionally require the exact configured Origin and JSON. Management needs an explicit fixture capability and recent authentication. Demo mode does not accept authenticated operations.
     */
    post: operations['membership_api_auth_memberships_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/auth/session': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Session
     * @description Local fictional authenticated mode only, except session mode discovery. Mutations additionally require the exact configured Origin and JSON. Management needs an explicit fixture capability and recent authentication. Demo mode does not accept authenticated operations.
     */
    get: operations['session_api_auth_session_get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/auth/users': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * User
     * @description Local fictional authenticated mode only, except session mode discovery. Mutations additionally require the exact configured Origin and JSON. Management needs an explicit fixture capability and recent authentication. Demo mode does not accept authenticated operations.
     */
    post: operations['user_api_auth_users_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/auth/workspace': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Workspace
     * @description Local fictional authenticated mode only, except session mode discovery. Mutations additionally require the exact configured Origin and JSON. Management needs an explicit fixture capability and recent authentication. Demo mode does not accept authenticated operations.
     */
    post: operations['workspace_api_auth_workspace_post'];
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
  '/api/cases/{case_id}/commitments': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** History */
    get: operations['history_api_cases__case_id__commitments_get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/commitments/{record_id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Inspect */
    get: operations['inspect_api_cases__case_id__commitments__record_id__get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/comparisons': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Comparison */
    post: operations['comparison_api_cases__case_id__comparisons_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/comparisons/{comparison_id}/selections': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Select */
    post: operations['select_api_cases__case_id__comparisons__comparison_id__selections_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/council/registry': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Registry */
    get: operations['registry_api_cases__case_id__council_registry_get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/council/runs': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Runs */
    get: operations['runs_api_cases__case_id__council_runs_get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/council/runs/{run_id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Run */
    get: operations['run_api_cases__case_id__council_runs__run_id__get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/council/runs/{run_id}/cancel': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Cancel */
    post: operations['cancel_api_cases__case_id__council_runs__run_id__cancel_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/council/runs/{run_id}/events': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Events */
    get: operations['events_api_cases__case_id__council_runs__run_id__events_get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/council/teams': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Teams */
    get: operations['teams_api_cases__case_id__council_teams_get'];
    put?: never;
    /** Propose */
    post: operations['propose_api_cases__case_id__council_teams_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/council/teams/{team_id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Team */
    get: operations['team_api_cases__case_id__council_teams__team_id__get'];
    /** Revise */
    put: operations['revise_api_cases__case_id__council_teams__team_id__put'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/council/teams/{team_id}/runs': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Start */
    post: operations['start_api_cases__case_id__council_teams__team_id__runs_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/evaluations': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Workspace */
    get: operations['workspace_api_cases__case_id__evaluations_get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/evaluations/activations': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Activate */
    post: operations['activate_api_cases__case_id__evaluations_activations_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/evaluations/configurations': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Configuration */
    post: operations['configuration_api_cases__case_id__evaluations_configurations_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/evaluations/datasets': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Dataset */
    post: operations['dataset_api_cases__case_id__evaluations_datasets_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/evaluations/pairs': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Pair */
    post: operations['pair_api_cases__case_id__evaluations_pairs_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/evaluations/ratings': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Rating */
    post: operations['rating_api_cases__case_id__evaluations_ratings_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/evaluations/records/{record_id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read */
    get: operations['read_api_cases__case_id__evaluations_records__record_id__get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/evaluations/reports': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Report */
    post: operations['report_api_cases__case_id__evaluations_reports_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/evaluations/rubrics': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Rubric */
    post: operations['rubric_api_cases__case_id__evaluations_rubrics_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/evaluations/splits': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Split */
    post: operations['split_api_cases__case_id__evaluations_splits_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/evaluations/unblindings': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Unblind */
    post: operations['unblind_api_cases__case_id__evaluations_unblindings_post'];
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
  '/api/cases/{case_id}/observations': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Observe */
    post: operations['observe_api_cases__case_id__observations_post'];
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
  '/api/cases/{case_id}/review': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Workspace */
    get: operations['workspace_api_cases__case_id__review_get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/review/records/{record_id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** History */
    get: operations['history_api_cases__case_id__review_records__record_id__get'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/roadmaps': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Draft */
    post: operations['draft_api_cases__case_id__roadmaps_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/roadmaps/{plan_id}/actions': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Action */
    post: operations['action_api_cases__case_id__roadmaps__plan_id__actions_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/roadmaps/{plan_id}/check-ins': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Checkin */
    post: operations['checkin_api_cases__case_id__roadmaps__plan_id__check_ins_post'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/cases/{case_id}/selections/{selection_id}/forecasts': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Forecast */
    post: operations['forecast_api_cases__case_id__selections__selection_id__forecasts_post'];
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
    /** Acceptance */
    Acceptance: {
      /**
       * Comparator
       * @default at_least
       * @enum {string}
       */
      comparator: 'at_least' | 'at_most' | 'exactly';
      /** Method */
      method?: string | null;
      /** Metric */
      metric?: string | null;
      /** Threshold */
      threshold?: string | null;
      /** Unit */
      unit?: string | null;
    };
    /**
     * AccessClass
     * @enum {string}
     */
    AccessClass: 'internal' | 'restricted';
    /**
     * AccountAction
     * @description An explicit empty action; identity/provider fields are never accepted.
     */
    AccountAction: Record<string, never>;
    /** ActivationCreate */
    ActivationCreate: {
      /**
       * Approved
       * @constant
       */
      approved: true;
      configuration: components['schemas']['EvidenceReference'];
      /** Expected Active */
      expected_active: string | null;
      /** Expected Case Version */
      expected_case_version: number;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      /** Reason */
      reason: string;
      report: components['schemas']['EvidenceReference'];
      rollback_to?: components['schemas']['EvidenceReference'] | null;
      /**
       * Target
       * @default demo
       * @enum {string}
       */
      target: 'demo' | 'real_default';
    };
    /** ActivationData */
    ActivationData: {
      configuration: components['schemas']['EvidenceReference'];
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      kind: 'activation';
      /**
       * Mode
       * @default local_demo
       * @constant
       */
      mode: 'local_demo';
      previous_activation: components['schemas']['EvidenceReference'] | null;
      report: components['schemas']['EvidenceReference'];
      rollback_to: components['schemas']['EvidenceReference'] | null;
    };
    /** AdaptiveReview */
    AdaptiveReview: {
      /**
       * Attempt Timeout Ms
       * @default 1000
       */
      attempt_timeout_ms: number;
      /**
       * @default {
       *       "adversarial": "unknown",
       *       "domain_sme": "unknown",
       *       "geopolitical": "unknown",
       *       "impact": "unknown",
       *       "impact_reason": "Impact has not been assessed",
       *       "neutral_supplied_sources_only": true,
       *       "preferences": "No preference supplied",
       *       "reversibility": "unknown",
       *       "review_emphasis": "balanced",
       *       "subject": "Unknown business subject",
       *       "time_cost_constraints": "Provider duration and cost are unknown",
       *       "uncertainty": "unknown"
       *     }
       */
      characteristics: components['schemas']['ReviewCharacteristics'];
      /**
       * Depth
       * @default standard
       * @enum {string}
       */
      depth: 'quick' | 'standard' | 'deep';
      /**
       * @default {
       *       "concurrency": 2,
       *       "cost_microusd": 40000,
       *       "duration_ms": 10000,
       *       "token_units": 32768
       *     }
       */
      limits: components['schemas']['RunLimits'];
      /**
       * Preparation Units
       * @default 768
       */
      preparation_units: number;
      /**
       * Risk Units
       * @default 1536
       */
      risk_units: number;
      /**
       * Rounds
       * @default 2
       */
      rounds: number;
      /**
       * Verification Units
       * @default 2560
       */
      verification_units: number;
    };
    /** AdvisorInput */
    AdvisorInput: {
      /**
       * Assignments
       * @default []
       */
      assignments: components['schemas']['AssignmentEdit'][];
      /**
       * Confirmed
       * @constant
       */
      confirmed: true;
      /**
       * Contexts
       * @default []
       */
      contexts: components['schemas']['ContextSelection'][];
      /**
       * Impact
       * @enum {string}
       */
      impact: 'simple' | 'complex' | 'uncertain';
      /**
       * @default {
       *       "breadth": "balanced",
       *       "excluded": [],
       *       "requested": []
       *     }
       */
      preferences: components['schemas']['Preferences'];
      /** Transcript */
      transcript: components['schemas']['ConversationTurn'][];
      understanding: components['schemas']['Understanding'];
      /**
       * Unknown Fields
       * @default []
       */
      unknown_fields: components['schemas']['CaseField'][];
    };
    /** AdvisorPlan */
    AdvisorPlan: {
      /**
       * Actor Id
       * Format: uuid
       */
      actor_id: string;
      /** Allowed Roles */
      allowed_roles: components['schemas']['Role'][];
      approval?: components['schemas']['PlanningApproval'] | null;
      /**
       * Audit Event Id
       * Format: uuid
       */
      audit_event_id: string;
      /**
       * Created At
       * Format: date-time
       */
      created_at: string;
      /**
       * Execution Allowed
       * @default false
       * @constant
       */
      execution_allowed: false;
      /**
       * Id
       * Format: uuid
       */
      id: string;
      input: components['schemas']['AdvisorInput'];
      /**
       * Owner Id
       * Format: uuid
       */
      owner_id: string;
      proposal: components['schemas']['AdvisorProposal'];
      /** Reason */
      reason: string;
      /**
       * Tenant Id
       * Format: uuid
       */
      tenant_id: string;
      /** Version */
      version: number;
      /**
       * Workspace Id
       * Format: uuid
       */
      workspace_id: string;
    };
    /** AdvisorPlanSummary */
    AdvisorPlanSummary: {
      /** Approved For Planning */
      approved_for_planning: boolean;
      /**
       * Created At
       * Format: date-time
       */
      created_at: string;
      /**
       * Execution Allowed
       * @default false
       * @constant
       */
      execution_allowed: false;
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Question */
      question: string;
      /** Version */
      version: number;
    };
    /** AdvisorProposal */
    AdvisorProposal: {
      /** Contexts */
      contexts: components['schemas']['SavedPlanningContext'][];
      /** Digest */
      digest: string;
      /**
       * Execution Allowed
       * @default false
       * @constant
       */
      execution_allowed: false;
      /** Explanation */
      explanation: string;
      /**
       * @default {
       *       "concurrency": 2,
       *       "cost_microusd": 40000,
       *       "duration_ms": 10000,
       *       "token_units": 32768
       *     }
       */
      limits: components['schemas']['RunLimits'];
      /** Missing Information */
      missing_information: string[];
      /**
       * Mode
       * @enum {string}
       */
      mode: 'one_to_one' | 'specialist_team';
      /** Omissions */
      omissions: string[];
      /** Perspectives */
      perspectives: components['schemas']['PlannedPerspective'][];
      /**
       * Policy Version
       * @default advisor-rules-1.0
       * @constant
       */
      policy_version: 'advisor-rules-1.0';
      /** Provider Cost Estimate */
      provider_cost_estimate?: null;
      /** Provider Time Estimate Ms */
      provider_time_estimate_ms?: null;
      /**
       * Schema Version
       * @default advisor-plan-1.0
       * @constant
       */
      schema_version: 'advisor-plan-1.0';
      summary: components['schemas']['Understanding'];
    };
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
    /** ApproveAdvisorPlan */
    ApproveAdvisorPlan: {
      /**
       * Approved
       * @constant
       */
      approved: true;
      /** Expected Version */
      expected_version: number;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      /** Proposal Digest */
      proposal_digest: string;
      /** Reason */
      reason: string;
    };
    /** AssignmentEdit */
    AssignmentEdit: {
      /** Question */
      question: string;
      role: components['schemas']['PlannedRole'];
    };
    /** AssumedValue */
    AssumedValue: {
      /**
       * Label
       * @default explicit_user_assumption
       * @constant
       */
      label: 'explicit_user_assumption';
      /** Name */
      name: string;
      /** Unit */
      unit: string;
      /** Value */
      value: string;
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
      | 'calculation_read'
      | 'council_team_proposed'
      | 'council_team_revised'
      | 'council_run_started'
      | 'council_run_read'
      | 'council_run_cancelled'
      | 'specialist_attempt'
      | 'council_verified'
      | 'council_round_finished'
      | 'comparison_committed'
      | 'decision_selected'
      | 'forecast_committed'
      | 'decision_history_read'
      | 'council_run_finished'
      | 'roadmap_drafted'
      | 'roadmap_confirmed'
      | 'roadmap_approved'
      | 'roadmap_reconsidered'
      | 'milestone_checked_in'
      | 'outcome_observed'
      | 'outcome_review_read'
      | 'evaluation_written'
      | 'evaluation_read'
      | 'advisor_plan_saved'
      | 'advisor_plan_approved'
      | 'advisor_plan_read';
    /** AuditEvent */
    AuditEvent: {
      action: components['schemas']['AuditAction'];
      actor_context?: components['schemas']['AuthBinding'] | null;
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
      policy_version:
        | 'business-1.0'
        | 'business-1.1'
        | 'business-1.2'
        | 'business-1.3'
        | 'business-1.4'
        | 'business-1.5'
        | 'business-1.6'
        | 'local-storage-1';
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
       * @enum {string}
       */
      schema_version: '1.0' | '1.1';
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
    /** AuthBinding */
    AuthBinding: {
      /**
       * Membership Id
       * Format: uuid
       */
      membership_id: string;
      /** Membership Version */
      membership_version: number;
      /**
       * Realm
       * @default authenticated
       * @constant
       */
      realm: 'authenticated';
      /**
       * Session Id
       * Format: uuid
       */
      session_id: string;
      /** User Epoch */
      user_epoch: number;
    };
    /**
     * Authority
     * @enum {string}
     */
    Authority: 'unverified' | 'reviewed' | 'authoritative';
    /** BaselineOrigin */
    BaselineOrigin: {
      /**
       * Cohort
       * @enum {string}
       */
      cohort: 'development' | 'validation' | 'final';
      /**
       * Cutoff
       * Format: date-time
       */
      cutoff: string;
      /** Exclusion */
      exclusion: string | null;
      forecast: components['schemas']['EvidenceReference'];
      /** Point */
      point: string | null;
      /** Purged */
      purged: components['schemas']['EvidenceReference'][];
      /** Training Forecasts */
      training_forecasts: components['schemas']['EvidenceReference'][];
      /** Training Observations */
      training_observations: components['schemas']['EvidenceReference'][];
    };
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
    /** BlindResponse */
    BlindResponse: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Label */
      label: string;
      /** Text */
      text: string;
    };
    /** CalculationCitation */
    CalculationCitation: {
      calculation?: components['schemas']['EvidenceReference'] | null;
      /** Id */
      id: string;
      /** Metric */
      metric: string;
      /** Unit */
      unit: string;
      /** Value */
      value: string;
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
    /** CancelCouncil */
    CancelCouncil: {
      /** Expected Control Version */
      expected_control_version: number;
      /** Reason */
      reason: string;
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
    /** @enum {string} */
    CaseField:
      | 'question'
      | 'goal'
      | 'constraints'
      | 'timing'
      | 'assumptions'
      | 'uncertainties';
    /** CaseInput */
    CaseInput: {
      /** @default internal */
      access_class: components['schemas']['AccessClass'];
      /**
       * Constraints
       * @default []
       */
      constraints: string[];
      intent?: components['schemas']['DecisionIntent'] | null;
      /**
       * Options
       * @description Up to30 labels; writes require uniqueness after NFKC, case folding and whitespace folding. Display labels are preserved.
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
      intent?: components['schemas']['DecisionIntent'] | null;
      /**
       * Options
       * @description Up to30 labels; writes require uniqueness after NFKC, case folding and whitespace folding. Display labels are preserved.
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
    /** CheckinCreate */
    CheckinCreate: {
      data: components['schemas']['CheckinData'];
      /** Expected Case Version */
      expected_case_version: number;
      /**
       * Expected Revision
       * Format: uuid
       */
      expected_revision: string;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      /** Reason */
      reason: string;
    };
    /** CheckinData */
    CheckinData: {
      /**
       * Available At
       * Format: date-time
       */
      available_at: string;
      corrects?: components['schemas']['EvidenceReference'] | null;
      /**
       * Decision
       * @enum {string}
       */
      decision: 'proceed' | 'hold' | 'revise' | 'stop';
      /** Deviations */
      deviations: string;
      /**
       * Event Time
       * Format: date-time
       */
      event_time: string;
      /** Measurement */
      measurement?: string | null;
      /** Measurement Unit */
      measurement_unit?: string | null;
      /** Milestone */
      milestone: string;
      /** Note */
      note: string;
      /**
       * Status
       * @enum {string}
       */
      status: 'not_started' | 'in_progress' | 'completed' | 'blocked';
      /** Warnings */
      warnings: string;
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
    /** CommitmentLineage */
    CommitmentLineage: {
      /** Calculations */
      calculations: components['schemas']['EvidenceReference'][];
      case: components['schemas']['EvidenceReference'];
      council_run: components['schemas']['EvidenceReference'];
      /** Evidence */
      evidence: components['schemas']['EvidenceReference'][];
      /** Quantitative Inputs */
      quantitative_inputs: components['schemas']['EvidenceReference'][];
      /** User Assumptions */
      user_assumptions: components['schemas']['EvidenceReference'][];
    };
    /** CommitmentSummary */
    CommitmentSummary: {
      /** Case Version */
      case_version: number;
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
       * Kind
       * @enum {string}
       */
      kind: 'comparison' | 'selection' | 'forecast';
      /**
       * Version
       * @default 1
       * @constant
       */
      version: 1;
    };
    /** CommitmentView */
    CommitmentView: {
      /**
       * Checked At
       * Format: date-time
       */
      checked_at: string;
      comparison: components['schemas']['ComparisonRecord'] | null;
      /**
       * Current Content Eligibility
       * @enum {string}
       */
      current_content_eligibility: 'eligible' | 'withheld' | 'not_assessed';
      historical_execution: components['schemas']['ExecutionVerificationStatus'];
      /** Notice */
      notice: string;
      /** Record */
      record:
        | (
            | components['schemas']['ComparisonRecord']
            | components['schemas']['SelectionRecord']
            | components['schemas']['ForecastRecord']
          )
        | null;
      summary: components['schemas']['CommitmentSummary'];
    };
    /** ComparatorContext */
    ComparatorContext: {
      case: components['schemas']['DecisionCase'];
      /** Configuration Hash */
      configuration_hash: string;
      /**
       * Cutoff
       * Format: date-time
       */
      cutoff: string;
      /** Snapshot Hash */
      snapshot_hash: string;
      /** Token Budget */
      token_budget: number;
    };
    /** ComparisonCreate */
    ComparisonCreate: {
      /**
       * Council Run Id
       * Format: uuid
       */
      council_run_id: string;
      data: components['schemas']['ComparisonData'];
      /** Expected Case Version */
      expected_case_version: number;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      previous_comparison?: components['schemas']['EvidenceReference'] | null;
      /** Reason */
      reason: string;
    };
    /** ComparisonData */
    ComparisonData: {
      /**
       * Acknowledged Illustrative
       * @constant
       */
      acknowledged_illustrative: true;
      /** Assumptions */
      assumptions: components['schemas']['AssumedValue'][];
      /** Change Triggers */
      change_triggers: string[];
      /** Dissent */
      dissent: string;
      /** Leading Indicators */
      leading_indicators: string[];
      /** Objective */
      objective: string;
      /** Options */
      options: components['schemas']['OptionAssessment'][];
      /** Recommendation Reason */
      recommendation_reason: string;
      /** Recommended Option */
      recommended_option: string | null;
      /**
       * Review At
       * Format: date-time
       */
      review_at: string;
      /** Uncertainty */
      uncertainty: string;
    };
    /** ComparisonRecord */
    ComparisonRecord: {
      access_class: components['schemas']['AccessClass'];
      /** Allowed Roles */
      allowed_roles: components['schemas']['Role'][];
      /** Approval */
      approval?: null;
      /**
       * Assembled By
       * @default documentation_steward_deterministic_v1
       * @constant
       */
      assembled_by: 'documentation_steward_deterministic_v1';
      /** Audit Event Ids */
      audit_event_ids: string[];
      /**
       * Authority
       * @default unverified
       * @constant
       */
      authority: 'unverified';
      /**
       * Case Id
       * Format: uuid
       */
      case_id: string;
      consent: components['schemas']['CaseConsent'];
      /**
       * Council Status
       * @enum {string}
       */
      council_status: 'completed' | 'partial';
      /** Coverage Limitations */
      coverage_limitations: string[];
      data: components['schemas']['ComparisonData'];
      /**
       * Domain
       * @default decision_outcome_history
       * @constant
       */
      domain: 'decision_outcome_history';
      /**
       * Evidence Strength
       * @default illustrative
       * @constant
       */
      evidence_strength: 'illustrative';
      /**
       * Execution Verified At
       * Format: date-time
       */
      execution_verified_at: string;
      /**
       * Factual Support Eligible
       * @default false
       * @constant
       */
      factual_support_eligible: false;
      freshness: components['schemas']['Freshness'];
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      kind: 'comparison';
      /**
       * Lifecycle
       * @default draft
       * @constant
       */
      lifecycle: 'draft';
      lineage: components['schemas']['CommitmentLineage'];
      /**
       * Owner Id
       * Format: uuid
       */
      owner_id: string;
      /** Owner Name */
      owner_name: string;
      previous_comparison: components['schemas']['EvidenceReference'] | null;
      /**
       * Projection Version
       * @default 4a-1.0
       * @constant
       */
      projection_version: '4a-1.0';
      /** Reason */
      reason: string;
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
      snapshot: components['schemas']['CouncilSnapshot'];
      source: components['schemas']['Source'];
      /**
       * Tenant Id
       * Format: uuid
       */
      tenant_id: string;
      /** Title */
      title: string;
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
    /** ConfigurationCreate */
    ConfigurationCreate: {
      /**
       * Default Depth
       * @default standard
       * @enum {string}
       */
      default_depth: 'quick' | 'standard' | 'deep';
      /** Expected Case Version */
      expected_case_version: number;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      /**
       * @default {
       *       "concurrency": 2,
       *       "cost_microusd": 40000,
       *       "duration_ms": 10000,
       *       "token_units": 32768
       *     }
       */
      limits: components['schemas']['RunLimits'];
      /**
       * Model Reference
       * @default deterministic-simulator-1.0
       * @constant
       */
      model_reference: 'deterministic-simulator-1.0';
      /**
       * Prompt Version
       * @default simulated-notes-1.0
       * @constant
       */
      prompt_version: 'simulated-notes-1.0';
      /** Reason */
      reason: string;
      /**
       * Registry Version
       * @default 1.1
       * @constant
       */
      registry_version: '1.1';
      /** Title */
      title: string;
    };
    /** ConfigurationData */
    ConfigurationData: {
      /**
       * Contract Version
       * @default 4c-1.1
       * @enum {string}
       */
      contract_version: '4c-1.0' | '4c-1.1';
      /**
       * Default Depth
       * @enum {string}
       */
      default_depth: 'quick' | 'standard' | 'deep';
      /**
       * Engine Versions
       * @default [
       *       "weighted-1.0",
       *       "decision_tree-1.0",
       *       "monte_carlo-1.1",
       *       "bayesian-1.0",
       *       "outcome-scores-1.0"
       *     ]
       */
      engine_versions: string[];
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      kind: 'configuration';
      /**
       * @default {
       *       "concurrency": 2,
       *       "cost_microusd": 40000,
       *       "duration_ms": 10000,
       *       "token_units": 32768
       *     }
       */
      limits: components['schemas']['RunLimits'];
      /**
       * Mode
       * @default local_demo
       * @constant
       */
      mode: 'local_demo';
      /** Model Reference */
      model_reference: string;
      /** Prompt Version */
      prompt_version: string;
      /** Registry Version */
      registry_version: string;
      /** Title */
      title: string;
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
    /** ContextSelection */
    ContextSelection: {
      case: components['schemas']['EvidenceReference'];
      /** Correction */
      correction?: string | null;
      /**
       * Current Confirmed
       * @constant
       */
      current_confirmed: true;
      /** Fields */
      fields: components['schemas']['CaseField'][];
      /**
       * Memory
       * @default []
       */
      memory: components['schemas']['EvidenceReference'][];
    };
    /** ConversationTurn */
    ConversationTurn: {
      /**
       * Kind
       * @enum {string}
       */
      kind: 'user_statement' | 'offline_prompt';
      /**
       * Speaker
       * @enum {string}
       */
      speaker: 'user' | 'advisor';
      /** Text */
      text: string;
    };
    /** CouncilEvent */
    CouncilEvent: {
      /**
       * Audit Event Id
       * Format: uuid
       */
      audit_event_id: string;
      /** Message */
      message: string;
      /**
       * Occurred At
       * Format: date-time
       */
      occurred_at: string;
      /**
       * Round Number
       * @default 1
       */
      round_number: number;
      /** Sequence */
      sequence: number;
      specialist?: components['schemas']['Specialist'] | null;
      /** Status */
      status: string;
    };
    /** CouncilNote */
    CouncilNote: {
      /** Id */
      id: string;
      /**
       * Template
       * @enum {string}
       */
      template:
        | 'evidence_gap'
        | 'calculation_gap'
        | 'model_limits'
        | 'shared_inputs'
        | 'review_provenance'
        | 'test_assumptions'
        | 'compare_options'
        | 'team_incomplete';
    };
    /** CouncilRegistry */
    CouncilRegistry: {
      /**
       * Accounting
       * @default Simulated units: ceil(UTF-8 bytes / 4); simulated cost only. External spend is zero.
       */
      accounting: string;
      /** Definitions */
      definitions: components['schemas']['SpecialistDefinition'][];
      /**
       * Global Concurrency
       * @default 2
       * @constant
       */
      global_concurrency: 2;
      /**
       * Live Configured
       * @default false
       * @constant
       */
      live_configured: false;
      /**
       * Max Active Runs
       * @default 2
       * @constant
       */
      max_active_runs: 2;
      /**
       * Provider
       * @default deterministic_simulator
       * @constant
       */
      provider: 'deterministic_simulator';
      /**
       * Provider Contract Version
       * @default 1.1
       * @enum {string}
       */
      provider_contract_version: '1.1' | '1.2';
      /**
       * Record Assembler
       * @default documentation_steward: deterministic; explicit user save only
       * @constant
       */
      record_assembler: 'documentation_steward: deterministic; explicit user save only';
      /**
       * Version
       * @default 1.0
       * @enum {string}
       */
      version: '1.0' | '1.1';
    };
    /** CouncilRound */
    CouncilRound: {
      advisor: components['schemas']['SpecialistOutput'] | null;
      /** Outputs */
      outputs: components['schemas']['SpecialistOutput'][];
      /** Round Number */
      round_number: number;
      verification: components['schemas']['VerificationReport'];
    };
    /** CouncilRun */
    CouncilRun: {
      /** Activities */
      activities: components['schemas']['RoleActivity'][];
      /**
       * Actor Id
       * Format: uuid
       */
      actor_id: string;
      advisor?: components['schemas']['SpecialistOutput'] | null;
      /**
       * Authority
       * @default unverified
       * @constant
       */
      authority: 'unverified';
      /**
       * Case Id
       * Format: uuid
       */
      case_id: string;
      /**
       * Consent Basis
       * @default synthetic_demo
       * @constant
       */
      consent_basis: 'synthetic_demo';
      /**
       * Context Domain
       * @default risk_dissent
       * @constant
       */
      context_domain: 'risk_dissent';
      /**
       * Control Version
       * @default 1
       */
      control_version: number;
      /**
       * Created At
       * Format: date-time
       */
      created_at: string;
      /**
       * Current Round
       * @default 1
       */
      current_round: number;
      /**
       * Events
       * @default []
       */
      events: components['schemas']['CouncilEvent'][];
      /**
       * External Cost Microusd
       * @default 0
       * @constant
       */
      external_cost_microusd: 0;
      /**
       * Factual Support Eligible
       * @default false
       * @constant
       */
      factual_support_eligible: false;
      /** Finished At */
      finished_at?: string | null;
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Live Provider Verified
       * @default false
       * @constant
       */
      live_provider_verified: false;
      /**
       * Outputs
       * @default []
       */
      outputs: components['schemas']['SpecialistOutput'][];
      /** Previous Run Id */
      previous_run_id?: string | null;
      /**
       * Provider
       * @default deterministic_simulator
       * @constant
       */
      provider: 'deterministic_simulator';
      /** Reason */
      reason: string;
      /**
       * Retention Basis
       * @default Local fictional demonstration; storage-mode retention
       * @enum {string}
       */
      retention_basis:
        | 'Process-local fictional demonstration; reset on restart'
        | 'Local fictional demonstration; storage-mode retention';
      /**
       * Round Results
       * @default []
       */
      round_results: components['schemas']['CouncilRound'][];
      /**
       * Schema Version
       * @default 3.1
       * @enum {string}
       */
      schema_version: '3.0' | '3.1' | '4.0';
      /**
       * Simulated
       * @default true
       * @constant
       */
      simulated: true;
      /**
       * Simulated Cost Microusd
       * @default 0
       */
      simulated_cost_microusd: number;
      /**
       * Status
       * @default queued
       * @enum {string}
       */
      status:
        | 'queued'
        | 'running'
        | 'completed'
        | 'partial'
        | 'blocked'
        | 'failed'
        | 'cancelled'
        | 'timed_out'
        | 'budget_exhausted';
      team: components['schemas']['TeamPlan'];
      /**
       * Tenant Id
       * Format: uuid
       */
      tenant_id: string;
      /**
       * Token Units
       * @default 0
       */
      token_units: number;
      verification?: components['schemas']['VerificationReport'] | null;
      verification_status?: components['schemas']['VerificationStatus'] | null;
      /**
       * Version
       * @default 1
       */
      version: number;
      /**
       * Workspace Id
       * Format: uuid
       */
      workspace_id: string;
    };
    /** CouncilRunView */
    CouncilRunView: {
      /**
       * Current Eligibility
       * @enum {string}
       */
      current_eligibility: 'not_assessed' | 'eligible' | 'withheld';
      current_verification?: components['schemas']['VerificationReport'] | null;
      /** Disclosure Allowed */
      disclosure_allowed: boolean;
      execution_verification_status: components['schemas']['ExecutionVerificationStatus'];
      /** Notice */
      notice: string;
      run: components['schemas']['CouncilRun'];
    };
    /** CouncilSnapshot */
    CouncilSnapshot: {
      /** Calculations */
      calculations: components['schemas']['CalculationResult'][];
      /**
       * Captured At
       * Format: date-time
       */
      captured_at: string;
      case: components['schemas']['DecisionCase'];
      /** Evidence */
      evidence: components['schemas']['LinkedEvidenceView'][];
      /** User Assumptions */
      user_assumptions: components['schemas']['CaseClaim'][];
    };
    /** Criterion */
    Criterion: {
      /** Name */
      name: string;
      /** Weight */
      weight: string;
    };
    /** DatasetCreate */
    DatasetCreate: {
      /** Expected Case Version */
      expected_case_version: number;
      /**
       * Forecasts
       * @default []
       */
      forecasts: components['schemas']['EvidenceReference'][];
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      /**
       * Include Goldens
       * @default true
       * @constant
       */
      include_goldens: true;
      /** Reason */
      reason: string;
      /** Title */
      title: string;
    };
    /** DatasetData */
    DatasetData: {
      case_snapshot: components['schemas']['DecisionCase'];
      /**
       * Development Cases
       * @default [
       *       "development-constant-example"
       *     ]
       */
      development_cases: string[];
      /** Entries */
      entries: components['schemas']['EvaluationEntry'][];
      /**
       * Evidence Class
       * @default fixture_simulator
       * @constant
       */
      evidence_class: 'fixture_simulator';
      /**
       * Golden Version
       * @default business-fixtures-1.0
       * @constant
       */
      golden_version: 'business-fixtures-1.0';
      /**
       * Held Out Cases
       * @default [
       *       "binary-known-answer",
       *       "continuous-known-answer",
       *       "zero-denominator",
       *       "malformed-number",
       *       "synthetic-provenance",
       *       "stale-evidence",
       *       "foreign-access",
       *       "routing",
       *       "abstention",
       *       "inert-injection",
       *       "eligible-policy-control",
       *       "routing-applicability",
       *       "deterministic-replay"
       *     ]
       */
      held_out_cases: string[];
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      kind: 'dataset';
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
      intent?: components['schemas']['DecisionIntent'] | null;
      /**
       * Options
       * @description Up to30 labels; writes require uniqueness after NFKC, case folding and whitespace folding. Display labels are preserved.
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
    /**
     * DecisionIntent
     * @description User-entered context, never factual evidence or inferred professional advice.
     */
    DecisionIntent: {
      /**
       * Assumptions
       * @default []
       */
      assumptions: string[];
      /**
       * Decision Domain
       * @default business
       * @constant
       */
      decision_domain: 'business';
      /** Desired Outcome */
      desired_outcome?: string | null;
      /**
       * Schema Version
       * @default intent-1.0
       * @constant
       */
      schema_version: 'intent-1.0';
      /** Timing */
      timing?: string | null;
      /**
       * Uncertainties
       * @default []
       */
      uncertainties: string[];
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
    /** DemoConfigurationPin */
    DemoConfigurationPin: {
      activation: components['schemas']['EvidenceReference'];
      configuration: components['schemas']['EvidenceReference'];
      /**
       * Default Depth
       * @enum {string}
       */
      default_depth: 'quick' | 'standard' | 'deep';
      /** Digest */
      digest: string;
      /**
       * @default {
       *       "concurrency": 2,
       *       "cost_microusd": 40000,
       *       "duration_ms": 10000,
       *       "token_units": 32768
       *     }
       */
      limits: components['schemas']['RunLimits'];
      /** Model Reference */
      model_reference: string;
      /** Prompt Version */
      prompt_version: string;
      /** Registry Version */
      registry_version: string;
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
    /** EvaluationEntry */
    EvaluationEntry: {
      forecast: components['schemas']['ForecastRecord'];
      /** Observations */
      observations: components['schemas']['OutcomeObservation'][];
    };
    /** EvaluationMetric */
    EvaluationMetric: {
      /** Denominator */
      denominator: number;
      /**
       * Evidence Class
       * @default fixture_simulator
       * @constant
       */
      evidence_class: 'fixture_simulator';
      /** Method */
      method: string;
      /** Name */
      name: string;
      /** Numerator */
      numerator: number;
      /** Value */
      value: string | null;
    };
    /** EvaluationRecord */
    EvaluationRecord: {
      access_class: components['schemas']['AccessClass'];
      /** Allowed Roles */
      allowed_roles: components['schemas']['Role'][];
      /** Approval */
      approval?: null;
      /** Audit Event Ids */
      audit_event_ids: string[];
      /**
       * Authority
       * @default unverified
       * @constant
       */
      authority: 'unverified';
      /**
       * Case Id
       * Format: uuid
       */
      case_id: string;
      /** Case Version */
      case_version: number;
      consent: components['schemas']['CaseConsent'];
      /** Data */
      data:
        | components['schemas']['DatasetData']
        | components['schemas']['RubricData']
        | components['schemas']['SplitData']
        | components['schemas']['ConfigurationData']
        | components['schemas']['ReportData']
        | components['schemas']['PairData']
        | components['schemas']['RatingData']
        | components['schemas']['UnblindData']
        | components['schemas']['ActivationData'];
      /** Digest */
      digest: string;
      /**
       * Domain
       * @default decision_outcome_history
       * @constant
       */
      domain: 'decision_outcome_history';
      /**
       * Evidence Strength
       * @default illustrative
       * @constant
       */
      evidence_strength: 'illustrative';
      /**
       * Factual Support Eligible
       * @default false
       * @constant
       */
      factual_support_eligible: false;
      freshness: components['schemas']['Freshness'];
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Lifecycle
       * @default draft
       * @constant
       */
      lifecycle: 'draft';
      /**
       * Owner Id
       * Format: uuid
       */
      owner_id: string;
      /** Owner Name */
      owner_name: string;
      /**
       * Projection Version
       * @default 4c-1.0
       * @constant
       */
      projection_version: '4c-1.0';
      /** Reason */
      reason: string;
      /** References */
      references: components['schemas']['EvidenceReference'][];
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
    /** EvaluationSummary */
    EvaluationSummary: {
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
      /** Kind */
      kind: string;
      /** Title */
      title: string;
      /**
       * Version
       * @default 1
       * @constant
       */
      version: 1;
    };
    /** EvaluationView */
    EvaluationView: {
      /**
       * Checked At
       * Format: date-time
       */
      checked_at: string;
      /** Notice */
      notice: string;
      pair?: components['schemas']['PairView'] | null;
      record: components['schemas']['EvaluationRecord'] | null;
      /**
       * State
       * @enum {string}
       */
      state: 'available' | 'withheld';
      summary: components['schemas']['EvaluationSummary'];
    };
    /** EvaluationWorkspace */
    EvaluationWorkspace: {
      activation_cursor?: components['schemas']['EvidenceReference'] | null;
      active: components['schemas']['EvidenceReference'] | null;
      /**
       * Checked At
       * Format: date-time
       */
      checked_at: string;
      /** Forecasts */
      forecasts: components['schemas']['EvidenceReference'][];
      /** Notice */
      notice: string;
      /** Records */
      records: components['schemas']['EvaluationSummary'][];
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
    ExecutionVerificationStatus:
      components['schemas']['VerificationStatus'] | 'unrecorded';
    /** ExplicitAssumption */
    ExplicitAssumption: {
      /** Id */
      id: string;
      /**
       * Label
       * @constant
       */
      label: 'explicit_assumption';
      /** Text */
      text: string;
      user_claim?: components['schemas']['EvidenceReference'] | null;
    };
    /** FactualClaim */
    FactualClaim: {
      /**
       * Citations
       * @default []
       */
      citations: components['schemas']['EvidenceReference'][];
      /** Id */
      id: string;
      /** Statement */
      statement: string;
    };
    /** ForecastCreate */
    ForecastCreate: {
      data: components['schemas']['ForecastData'];
      /** Expected Case Version */
      expected_case_version: number;
      /**
       * Expected Selection Version
       * @constant
       */
      expected_selection_version: 1;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      previous_forecast?: components['schemas']['EvidenceReference'] | null;
      /** Reason */
      reason: string;
    };
    /** ForecastData */
    ForecastData: {
      /**
       * Acknowledged Illustrative
       * @constant
       */
      acknowledged_illustrative: true;
      /** Assumptions */
      assumptions: components['schemas']['AssumedValue'][];
      /** Baseline */
      baseline?: string | null;
      /** Baseline As Of */
      baseline_as_of?: string | null;
      calculation?: components['schemas']['SavedMetric'] | null;
      /** Change Triggers */
      change_triggers: string;
      context: components['schemas']['Units'];
      /**
       * Direction
       * @enum {string}
       */
      direction: 'increase' | 'decrease' | 'maintain';
      /** Evidence Plan */
      evidence_plan?: string | null;
      /** Evidence Plan Owner */
      evidence_plan_owner?: string | null;
      /**
       * Forecast Kind
       * @default baseline_conditional_not_causal
       * @constant
       */
      forecast_kind: 'baseline_conditional_not_causal';
      /** Invalidation Conditions */
      invalidation_conditions: string;
      /**
       * Method
       * @enum {string}
       */
      method: 'explicit_user_estimate' | 'saved_calculation' | 'not_estimable';
      /** Method Version */
      method_version: string;
      /** Metric */
      metric: string;
      /** Not Estimable Reason */
      not_estimable_reason?: string | null;
      /** Option */
      option: string;
      /** Outcome Type */
      outcome_type?: ('binary_event' | 'continuous_point') | null;
      /** Point */
      point?: string | null;
      /** Population */
      population: string;
      /** Resolution Rule */
      resolution_rule?: string | null;
      /**
       * Review At
       * Format: date-time
       */
      review_at: string;
      /**
       * Status
       * @enum {string}
       */
      status: 'estimable' | 'not_estimable';
      /**
       * Target Start
       * Format: date-time
       */
      target_start: string;
      /** Uncertainty */
      uncertainty: string;
    };
    /** ForecastRecord */
    ForecastRecord: {
      access_class: components['schemas']['AccessClass'];
      /** Allowed Roles */
      allowed_roles: components['schemas']['Role'][];
      /** Approval */
      approval?: null;
      /**
       * Assembled By
       * @default documentation_steward_deterministic_v1
       * @constant
       */
      assembled_by: 'documentation_steward_deterministic_v1';
      /** Audit Event Ids */
      audit_event_ids: string[];
      /**
       * Authority
       * @default unverified
       * @constant
       */
      authority: 'unverified';
      /**
       * Case Id
       * Format: uuid
       */
      case_id: string;
      comparison: components['schemas']['EvidenceReference'];
      consent: components['schemas']['CaseConsent'];
      data: components['schemas']['ForecastData'];
      /**
       * Domain
       * @default decision_outcome_history
       * @constant
       */
      domain: 'decision_outcome_history';
      /**
       * Evidence Strength
       * @default illustrative
       * @constant
       */
      evidence_strength: 'illustrative';
      /**
       * Factual Support Eligible
       * @default false
       * @constant
       */
      factual_support_eligible: false;
      freshness: components['schemas']['Freshness'];
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Issued At
       * Format: date-time
       */
      issued_at: string;
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      kind: 'forecast';
      /**
       * Lifecycle
       * @default draft
       * @constant
       */
      lifecycle: 'draft';
      lineage: components['schemas']['CommitmentLineage'];
      /** Method Identity */
      method_identity: string;
      /**
       * Owner Id
       * Format: uuid
       */
      owner_id: string;
      /** Owner Name */
      owner_name: string;
      previous_forecast?: components['schemas']['EvidenceReference'] | null;
      /**
       * Projection Version
       * @default 4a-1.0
       * @constant
       */
      projection_version: '4a-1.0';
      /** Reason */
      reason: string;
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
      /** Selected Option */
      selected_option: boolean;
      selection: components['schemas']['EvidenceReference'];
      source: components['schemas']['Source'];
      /**
       * Target End
       * Format: date-time
       */
      target_end: string;
      /**
       * Tenant Id
       * Format: uuid
       */
      tenant_id: string;
      /** Title */
      title: string;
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
    /** GateState */
    GateState: {
      /** Name */
      name: string;
      /** Reason */
      reason: string;
      /**
       * State
       * @enum {string}
       */
      state: 'passed' | 'failed' | 'blocked' | 'unverified';
    };
    /** GoldenResult */
    GoldenResult: {
      /** Actual */
      actual: string;
      /** Expected */
      expected: string;
      /** Name */
      name: string;
      /**
       * State
       * @enum {string}
       */
      state: 'passed' | 'failed';
    };
    /** HealthResponse */
    HealthResponse: {
      /**
       * Mode
       * @default local_demo
       * @enum {string}
       */
      mode: 'local_demo' | 'local_authenticated';
      /**
       * Status
       * @default ok
       * @constant
       */
      status: 'ok';
      /**
       * Storage Mode
       * @default memory
       * @enum {string}
       */
      storage_mode: 'memory' | 'sqlite';
      /** Storage Schema */
      storage_schema?: number | null;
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
    /** LocalUser */
    LocalUser: {
      /** Display Name */
      display_name: string;
      /**
       * Enabled
       * @default true
       */
      enabled: boolean;
      /** Epoch */
      epoch: number;
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Issuer */
      issuer: string;
      /**
       * Management
       * @default false
       */
      management: boolean;
      /** Subject */
      subject: string;
      /** Version */
      version: number;
    };
    /** ManagementView */
    ManagementView: {
      /** Events */
      events: components['schemas']['SecurityEvent'][];
      /** Memberships */
      memberships: components['schemas']['Membership'][];
      /** Users */
      users: components['schemas']['LocalUser'][];
    };
    /** Measure */
    Measure: {
      context: components['schemas']['Units'];
      /** Value */
      value: string;
    };
    /** MemberLimits */
    MemberLimits: {
      /**
       * Cost Microusd
       * @default 4096
       */
      cost_microusd: number;
      /**
       * Retries
       * @default 1
       */
      retries: number;
      /**
       * Timeout Ms
       * @default 1000
       */
      timeout_ms: number;
      /**
       * Token Units
       * @default 4096
       */
      token_units: number;
    };
    /** Membership */
    Membership: {
      /**
       * Changed At
       * Format: date-time
       */
      changed_at: string;
      /**
       * Enabled
       * @default true
       */
      enabled: boolean;
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Reason */
      reason: string;
      role: components['schemas']['Role'];
      /**
       * Tenant Id
       * Format: uuid
       */
      tenant_id: string;
      /**
       * User Id
       * Format: uuid
       */
      user_id: string;
      /** Version */
      version: number;
      /**
       * Workspace Id
       * Format: uuid
       */
      workspace_id: string;
    };
    /** MembershipChange */
    MembershipChange: {
      /** Enabled */
      enabled: boolean;
      /** Expected Version */
      expected_version: number;
      /** Reason */
      reason: string;
      role: components['schemas']['Role'];
      /**
       * Tenant Id
       * Format: uuid
       */
      tenant_id: string;
      /**
       * User Id
       * Format: uuid
       */
      user_id: string;
      /**
       * Workspace Id
       * Format: uuid
       */
      workspace_id: string;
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
    /** Milestone */
    Milestone: {
      acceptance?: components['schemas']['Acceptance'];
      /** Deadline */
      deadline?: string | null;
      /** Deliverable */
      deliverable?: string | null;
      /**
       * Dependencies
       * @default []
       */
      dependencies: string[];
      /**
       * Feasibility
       * @default unknown
       * @enum {string}
       */
      feasibility: 'feasible' | 'conditional' | 'infeasible' | 'unknown';
      /** Feasibility Reason */
      feasibility_reason?: string | null;
      /** Hold When */
      hold_when?: string | null;
      /** Key */
      key: string;
      /** Mitigation */
      mitigation?: string | null;
      mitigation_cost?: components['schemas']['MitigationCost'] | null;
      /** Owner */
      owner?: string | null;
      /** Proceed When */
      proceed_when?: string | null;
      /** Relevance */
      relevance?: string | null;
      /** Residual Risks */
      residual_risks?: string | null;
      /**
       * Resources
       * @default []
       */
      resources: components['schemas']['PlanResource'][];
      /** Revise When */
      revise_when?: string | null;
      /** Stage Risks */
      stage_risks?: string | null;
      /** Start At */
      start_at?: string | null;
      /** Stop When */
      stop_when?: string | null;
      /** Timezone */
      timezone?: string | null;
      /** Warning Indicators */
      warning_indicators?: string | null;
    };
    /** MilestoneCheckin */
    MilestoneCheckin: {
      access_class: components['schemas']['AccessClass'];
      /** Allowed Roles */
      allowed_roles: components['schemas']['Role'][];
      /** Approval */
      approval?: null;
      /**
       * Assembled By
       * @default documentation_steward_deterministic_v1
       * @constant
       */
      assembled_by: 'documentation_steward_deterministic_v1';
      /** Audit Event Ids */
      audit_event_ids: string[];
      /**
       * Authority
       * @default unverified
       * @constant
       */
      authority: 'unverified';
      /**
       * Case Id
       * Format: uuid
       */
      case_id: string;
      comparison: components['schemas']['EvidenceReference'];
      consent: components['schemas']['CaseConsent'];
      data: components['schemas']['CheckinData'];
      /**
       * Domain
       * @default decision_outcome_history
       * @constant
       */
      domain: 'decision_outcome_history';
      /**
       * Evidence Strength
       * @default illustrative
       * @constant
       */
      evidence_strength: 'illustrative';
      /**
       * Factual Support Eligible
       * @default false
       * @constant
       */
      factual_support_eligible: false;
      freshness: components['schemas']['Freshness'];
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      kind: 'milestone_checkin';
      /** Late */
      late: boolean;
      /**
       * Lifecycle
       * @default draft
       * @constant
       */
      lifecycle: 'draft';
      lineage: components['schemas']['CommitmentLineage'];
      /**
       * Owner Id
       * Format: uuid
       */
      owner_id: string;
      /** Owner Name */
      owner_name: string;
      plan: components['schemas']['EvidenceReference'];
      previous_checkin: components['schemas']['EvidenceReference'] | null;
      /**
       * Projection Version
       * @default 4b-1.0
       * @constant
       */
      projection_version: '4b-1.0';
      /** Reason */
      reason: string;
      /**
       * Related Record Ids
       * @default []
       */
      related_record_ids: string[];
      /** Retention Basis */
      retention_basis: string;
      /**
       * Revision
       * Format: uuid
       */
      revision: string;
      /**
       * Schema Version
       * @default 1.0
       * @constant
       */
      schema_version: '1.0';
      selection: components['schemas']['EvidenceReference'];
      source: components['schemas']['Source'];
      /**
       * Tenant Id
       * Format: uuid
       */
      tenant_id: string;
      /** Title */
      title: string;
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
    /** MitigationCost */
    MitigationCost: {
      context?: components['schemas']['Units'] | null;
      /** Explanation */
      explanation: string;
      /**
       * Label
       * @default explicit_user_assumption
       * @constant
       */
      label: 'explicit_user_assumption';
      /**
       * Status
       * @default not_estimable
       * @enum {string}
       */
      status: 'user_estimate' | 'not_estimable';
      /** Value */
      value?: string | null;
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
    /** ObservationCreate */
    ObservationCreate: {
      data: components['schemas']['ObservationData'];
      /** Expected Case Version */
      expected_case_version: number;
      /**
       * Expected Revision
       * Format: uuid
       */
      expected_revision: string;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      /** Reason */
      reason: string;
    };
    /** ObservationData */
    ObservationData: {
      /**
       * Acknowledged Illustrative
       * @constant
       */
      acknowledged_illustrative: true;
      /**
       * Available At
       * Format: date-time
       */
      available_at: string;
      checkin?: components['schemas']['EvidenceReference'] | null;
      context: components['schemas']['Units'];
      /**
       * Event Time
       * Format: date-time
       */
      event_time: string;
      /** Explanation */
      explanation: string;
      /** External Changes */
      external_changes: string;
      forecast: components['schemas']['EvidenceReference'];
      /** Implementation Deviations */
      implementation_deviations: string;
      /** Metric */
      metric: string;
      /** Population */
      population: string;
      /** Source Reference */
      source_reference: string;
      /**
       * State
       * @enum {string}
       */
      state: 'observed' | 'missing' | 'censored' | 'not_yet_due';
      supersedes?: components['schemas']['EvidenceReference'] | null;
      /**
       * Target End
       * Format: date-time
       */
      target_end: string;
      /**
       * Target Start
       * Format: date-time
       */
      target_start: string;
      /** Value */
      value?: string | null;
    };
    /** OptionAssessment */
    OptionAssessment: {
      /** Dependencies */
      dependencies: string;
      /**
       * Feasibility
       * @enum {string}
       */
      feasibility: 'feasible' | 'conditional' | 'infeasible' | 'unknown';
      /** Feasibility Reason */
      feasibility_reason: string;
      /**
       * Label
       * @default structured_user_assessment_not_verified_fact
       * @constant
       */
      label: 'structured_user_assessment_not_verified_fact';
      /** Missing Information */
      missing_information: string;
      /** Mitigation */
      mitigation: string;
      mitigation_cost: components['schemas']['MitigationCost'];
      /** Option */
      option: string;
      /** Qualitative Risks */
      qualitative_risks: string;
      /** Quantitative Limitations */
      quantitative_limitations: string;
      /**
       * Quantitative Risks
       * @default []
       */
      quantitative_risks: components['schemas']['SavedMetric'][];
      /** Residual Risks */
      residual_risks: string;
      /** Resources */
      resources: string;
    };
    /** OutcomeObservation */
    OutcomeObservation: {
      access_class: components['schemas']['AccessClass'];
      /** Allowed Roles */
      allowed_roles: components['schemas']['Role'][];
      /** Approval */
      approval?: null;
      /**
       * Assembled By
       * @default documentation_steward_deterministic_v1
       * @constant
       */
      assembled_by: 'documentation_steward_deterministic_v1';
      /** Audit Event Ids */
      audit_event_ids: string[];
      /**
       * Authority
       * @default unverified
       * @constant
       */
      authority: 'unverified';
      /**
       * Case Id
       * Format: uuid
       */
      case_id: string;
      comparison: components['schemas']['EvidenceReference'];
      consent: components['schemas']['CaseConsent'];
      data: components['schemas']['ObservationData'];
      /**
       * Domain
       * @default decision_outcome_history
       * @constant
       */
      domain: 'decision_outcome_history';
      /**
       * Evidence Strength
       * @default illustrative
       * @constant
       */
      evidence_strength: 'illustrative';
      /**
       * Factual Support Eligible
       * @default false
       * @constant
       */
      factual_support_eligible: false;
      freshness: components['schemas']['Freshness'];
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      kind: 'outcome_observation';
      /**
       * Lifecycle
       * @default draft
       * @constant
       */
      lifecycle: 'draft';
      lineage: components['schemas']['CommitmentLineage'];
      /**
       * Owner Id
       * Format: uuid
       */
      owner_id: string;
      /** Owner Name */
      owner_name: string;
      /**
       * Projection Version
       * @default 4b-1.0
       * @constant
       */
      projection_version: '4b-1.0';
      /** Reason */
      reason: string;
      /**
       * Related Record Ids
       * @default []
       */
      related_record_ids: string[];
      /** Retention Basis */
      retention_basis: string;
      /**
       * Revision
       * Format: uuid
       */
      revision: string;
      /**
       * Schema Version
       * @default 1.0
       * @constant
       */
      schema_version: '1.0';
      selection: components['schemas']['EvidenceReference'];
      source: components['schemas']['Source'];
      /**
       * Tenant Id
       * Format: uuid
       */
      tenant_id: string;
      /** Title */
      title: string;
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
    /** OutcomeReview */
    OutcomeReview: {
      /** Abstained */
      abstained: boolean;
      /**
       * Checked At
       * Format: date-time
       */
      checked_at: string;
      /** Excluded */
      excluded: number;
      /** Groups */
      groups: components['schemas']['ScoreGroup'][];
      /** Limitations */
      limitations: string[];
      /**
       * Method Version
       * @default outcome-scores-1.0
       * @constant
       */
      method_version: 'outcome-scores-1.0';
      /**
       * Precision
       * @default 40
       * @constant
       */
      precision: 40;
      /**
       * Rounding
       * @default ROUND_HALF_EVEN; six decimal places
       * @constant
       */
      rounding: 'ROUND_HALF_EVEN; six decimal places';
      /** Rows */
      rows: components['schemas']['ScoreRow'][];
      /** Scored */
      scored: number;
      /** Total Visible Forecasts */
      total_visible_forecasts: number;
    };
    /** PairCreate */
    PairCreate: {
      /** Expected Case Version */
      expected_case_version: number;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      /** Reason */
      reason: string;
      report: components['schemas']['EvidenceReference'];
      /** Seed */
      seed: number;
      /**
       * Token Budget
       * @default 512
       */
      token_budget: number;
    };
    /** PairData */
    PairData: {
      /** Arms */
      arms: [string, string];
      /** Assignment Nonce */
      assignment_nonce: string;
      case_snapshot?: components['schemas']['DecisionCase'] | null;
      /**
       * Comparator Version
       * @default nonrepresentative-fixture-pair-1.1
       * @enum {string}
       */
      comparator_version:
        | 'nonrepresentative-fixture-pair-1.0'
        | 'nonrepresentative-fixture-pair-1.1';
      /**
       * Information Cutoff
       * Format: date-time
       */
      information_cutoff: string;
      input_snapshot?: components['schemas']['ComparatorContext'] | null;
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      kind: 'pair';
      /**
       * Provider Identity
       * @default fixture-no-live-provider
       * @constant
       */
      provider_identity: 'fixture-no-live-provider';
      report: components['schemas']['EvidenceReference'];
      /** Responses */
      responses: [
        components['schemas']['BlindResponse'],
        components['schemas']['BlindResponse'],
      ];
      /** Seed */
      seed: number;
      /** Snapshot Hash */
      snapshot_hash: string;
      /** Token Budget */
      token_budget: number;
    };
    /** PairView */
    PairView: {
      /** Case Version */
      case_version?: number | null;
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Information Cutoff */
      information_cutoff?: string | null;
      /** Notice */
      notice: string;
      /**
       * Report Id
       * Format: uuid
       */
      report_id: string;
      /** Responses */
      responses: [
        components['schemas']['BlindResponse'],
        components['schemas']['BlindResponse'],
      ];
      rubric: components['schemas']['RubricData'];
      /** Scored Response Ids */
      scored_response_ids: string[];
      /** Snapshot Hash */
      snapshot_hash?: string | null;
    };
    /** PlannedPerspective */
    PlannedPerspective: {
      /** Domains */
      domains: components['schemas']['ContextDomain'][];
      /**
       * Execution Allowed
       * @default false
       * @constant
       */
      execution_allowed: false;
      /** Expected Contribution */
      expected_contribution: string;
      /** Name */
      name: string;
      /** Question */
      question: string;
      /** Reason */
      reason: string;
      /** Required */
      required: boolean;
      role: components['schemas']['PlannedRole'];
      /**
       * Tools Granted
       * @default []
       */
      tools_granted: string[];
    };
    PlannedRole: components['schemas']['Specialist'] | 'conversation_advisor';
    /** PlanningApproval */
    PlanningApproval: {
      /**
       * Actor Id
       * Format: uuid
       */
      actor_id: string;
      /**
       * Execution Allowed
       * @default false
       * @constant
       */
      execution_allowed: false;
      /**
       * Occurred At
       * Format: date-time
       */
      occurred_at: string;
      /** Proposal Digest */
      proposal_digest: string;
      /** Proposal Version */
      proposal_version: number;
      /** Reason */
      reason: string;
    };
    /** PlanningEvidence */
    PlanningEvidence: {
      captured_source?: components['schemas']['CaseMemory'] | null;
      /**
       * Factual Support Eligible
       * @default false
       * @constant
       */
      factual_support_eligible: false;
      /** Freshness */
      freshness: string;
      /**
       * Notice
       * @default Planning reference only; never factual support from this proposal
       */
      notice: string;
      record: components['schemas']['CaseMemory'];
    };
    /** PlanResource */
    PlanResource: {
      /** Currency */
      currency?: string | null;
      /** Horizon Months */
      horizon_months: number;
      /** Name */
      name: string;
      /** Quantity */
      quantity?: string | null;
      /**
       * Unit
       * @enum {string}
       */
      unit: 'hours' | 'people' | 'items' | 'currency';
    };
    /** PlanRisk */
    PlanRisk: {
      /** Added Risks */
      added_risks?: string | null;
      /** Dependencies */
      dependencies?: string | null;
      /**
       * Feasibility
       * @default unknown
       * @enum {string}
       */
      feasibility: 'feasible' | 'conditional' | 'infeasible' | 'unknown';
      /** Feasibility Reason */
      feasibility_reason?: string | null;
      /**
       * Label
       * @default explicit_user_risk_assessment_not_verified_fact
       * @constant
       */
      label: 'explicit_user_risk_assessment_not_verified_fact';
      /** Mitigation */
      mitigation?: string | null;
      mitigation_cost?: components['schemas']['MitigationCost'] | null;
      /** Qualitative Risks */
      qualitative_risks?: string | null;
      /** Removed Risks */
      removed_risks?: string | null;
      /** Residual Risks */
      residual_risks?: string | null;
      /** Resources */
      resources?: string | null;
      /** Timing */
      timing?: string | null;
      /** Uncertainty */
      uncertainty?: string | null;
    };
    /** Preferences */
    Preferences: {
      /**
       * Breadth
       * @default balanced
       * @enum {string}
       */
      breadth: 'fewer' | 'balanced' | 'more';
      /**
       * Excluded
       * @default []
       */
      excluded: components['schemas']['Specialist'][];
      /**
       * Requested
       * @default []
       */
      requested: components['schemas']['Specialist'][];
    };
    /** ProposalInput */
    ProposalInput: {
      adaptive?: components['schemas']['AdaptiveReview'] | null;
      /**
       * Calculations
       * @default []
       */
      calculations: components['schemas']['EvidenceReference'][];
      /**
       * Evidence
       * @default []
       */
      evidence: components['schemas']['EvidenceReference'][];
      /** Expected Case Version */
      expected_case_version: number;
      /** Previous Run Id */
      previous_run_id?: string | null;
      /** Reason */
      reason: string;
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
    /** RatingCreate */
    RatingCreate: {
      /** Abstained */
      abstained: boolean;
      /** Citations */
      citations: number;
      /** Cited Claims */
      cited_claims: number;
      /** Claims Needing Citations */
      claims_needing_citations: number;
      /** Context Relevance */
      context_relevance: number;
      /** Expected Case Version */
      expected_case_version: number;
      /** Fresh Citations */
      fresh_citations: number;
      /** Freshness Checks */
      freshness_checks: number;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      /** Material Claims */
      material_claims: number;
      /** Note */
      note: string;
      pair: components['schemas']['EvidenceReference'];
      /** Reason */
      reason: string;
      /**
       * Response Id
       * Format: uuid
       */
      response_id: string;
      /** Unsupported Claims */
      unsupported_claims: number;
      /** Valid Citations */
      valid_citations: number;
    };
    /** RatingData */
    RatingData: {
      /** Abstained */
      abstained: boolean;
      /**
       * Assessor Id
       * Format: uuid
       */
      assessor_id: string;
      /** Citations */
      citations: number;
      /** Cited Claims */
      cited_claims: number;
      /** Claims Needing Citations */
      claims_needing_citations: number;
      /** Context Relevance */
      context_relevance: number;
      /** Fresh Citations */
      fresh_citations: number;
      /** Freshness Checks */
      freshness_checks: number;
      /** Human Comprehension */
      human_comprehension?: null;
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      kind: 'rating';
      /** Material Claims */
      material_claims: number;
      /** Note */
      note: string;
      pair: components['schemas']['EvidenceReference'];
      /**
       * Response Id
       * Format: uuid
       */
      response_id: string;
      /** Task Time Seconds */
      task_time_seconds?: null;
      /** Unsupported Claims */
      unsupported_claims: number;
      /** Valid Citations */
      valid_citations: number;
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
    /** ReportCreate */
    ReportCreate: {
      configuration: components['schemas']['EvidenceReference'];
      dataset: components['schemas']['EvidenceReference'];
      /** Expected Case Version */
      expected_case_version: number;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      /** Reason */
      reason: string;
      rubric: components['schemas']['EvidenceReference'];
      split: components['schemas']['EvidenceReference'];
    };
    /** ReportData */
    ReportData: {
      baseline_scores: components['schemas']['OutcomeReview'];
      configuration: components['schemas']['EvidenceReference'];
      dataset: components['schemas']['EvidenceReference'];
      /**
       * Default Path Gate
       * @default blocked
       * @constant
       */
      default_path_gate: 'blocked';
      /**
       * Demo Gate
       * @enum {string}
       */
      demo_gate: 'passed' | 'failed';
      /**
       * Evidence Class
       * @default fixture_simulator
       * @constant
       */
      evidence_class: 'fixture_simulator';
      final_baseline_scores: components['schemas']['OutcomeReview'];
      final_scores: components['schemas']['OutcomeReview'];
      forecast_scores: components['schemas']['OutcomeReview'];
      /** Gates */
      gates: components['schemas']['GateState'][];
      /** Goldens */
      goldens: components['schemas']['GoldenResult'][];
      /**
       * Harness Version
       * @default evaluation-1.1
       * @enum {string}
       */
      harness_version: 'evaluation-1.0' | 'evaluation-1.1';
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      kind: 'report';
      /** Metrics */
      metrics: components['schemas']['EvaluationMetric'][];
      /** Origins */
      origins: components['schemas']['BaselineOrigin'][];
      /** Producing Versions */
      producing_versions: string[];
      rubric: components['schemas']['EvidenceReference'];
      /** Runtime */
      runtime: string;
      split: components['schemas']['EvidenceReference'];
      /**
       * Uncertainty Method
       * @default descriptive_only_no_sampling_inference
       * @constant
       */
      uncertainty_method: 'descriptive_only_no_sampling_inference';
      validation_scores: components['schemas']['OutcomeReview'];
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
    /** ReviewCharacteristics */
    ReviewCharacteristics: {
      /**
       * Adversarial
       * @default unknown
       * @enum {string}
       */
      adversarial: 'requested' | 'not_needed' | 'unknown';
      /**
       * Domain Sme
       * @default unknown
       * @enum {string}
       */
      domain_sme: 'requested' | 'not_needed' | 'unknown';
      /**
       * Geopolitical
       * @default unknown
       * @enum {string}
       */
      geopolitical: 'requested' | 'not_needed' | 'unknown';
      /**
       * Impact
       * @default unknown
       * @enum {string}
       */
      impact: 'low' | 'medium' | 'high' | 'unknown';
      /**
       * Impact Reason
       * @default Impact has not been assessed
       */
      impact_reason: string;
      /**
       * Neutral Supplied Sources Only
       * @default true
       * @constant
       */
      neutral_supplied_sources_only: true;
      /**
       * Preferences
       * @default No preference supplied
       */
      preferences: string;
      /**
       * Reversibility
       * @default unknown
       * @enum {string}
       */
      reversibility:
        'reversible' | 'partly_reversible' | 'hard_to_reverse' | 'unknown';
      /**
       * Review Emphasis
       * @default balanced
       * @enum {string}
       */
      review_emphasis: 'balanced' | 'evidence' | 'quantitative' | 'risk';
      /**
       * Subject
       * @default Unknown business subject
       */
      subject: string;
      /**
       * Time Cost Constraints
       * @default Provider duration and cost are unknown
       */
      time_cost_constraints: string;
      /**
       * Uncertainty
       * @default unknown
       * @enum {string}
       */
      uncertainty: 'low' | 'medium' | 'high' | 'unknown';
    };
    /** ReviewDetail */
    ReviewDetail: {
      /**
       * Checked At
       * Format: date-time
       */
      checked_at: string;
      confirmation: components['schemas']['EvidenceReference'] | null;
      /** Current Status */
      current_status:
        | (
            | 'draft'
            | 'confirmed'
            | 'approved'
            | 'superseded'
            | 'reconsideration_requested'
            | 'stale'
            | 'withheld'
          )
        | null;
      /** Currently Approved */
      currently_approved: boolean;
      /** Historical Status */
      historical_status:
        | (
            | 'draft'
            | 'confirmed'
            | 'approved'
            | 'superseded'
            | 'reconsideration_requested'
            | 'stale'
            | 'withheld'
          )
        | null;
      /** Missing Information */
      missing_information: string[];
      parent: components['schemas']['CommitmentView'];
      plan: components['schemas']['RoadmapRecord'] | null;
      /** Record */
      record:
        | (
            | components['schemas']['RoadmapRecord']
            | components['schemas']['RoadmapAction']
            | components['schemas']['MilestoneCheckin']
            | components['schemas']['OutcomeObservation']
          )
        | null;
      selection: components['schemas']['SelectionRecord'] | null;
      summary: components['schemas']['ReviewSummary'];
    };
    /** ReviewSchedule */
    ReviewSchedule: {
      /**
       * Definition
       * @default One round: initial Risk without peers, scheduled preparation batches, Verifier/server checks, then Advisor. No automatic extra round. Standard and Deep demonstrate bounded orchestration and may repeat simulated conclusions; extra rounds do not add independent judgment.
       */
      definition: string;
      /** Maximum Attempts */
      maximum_attempts: number;
      /** Maximum Events */
      maximum_events: number;
      /** Maximum Simulated Cost Microusd */
      maximum_simulated_cost_microusd: number;
      /** Maximum Simulated Units */
      maximum_simulated_units: number;
      /** Omissions */
      omissions: string[];
      /** Phases */
      phases: components['schemas']['ScheduledPhase'][];
      /** Provider Cost Estimate Microusd */
      provider_cost_estimate_microusd?: null;
      /** Provider Time Estimate Ms */
      provider_time_estimate_ms?: null;
      /** Routing Explanation */
      routing_explanation: string[];
      /** Scheduled Timeout Ms */
      scheduled_timeout_ms: number;
      /**
       * Suggested Depth
       * @default standard
       * @enum {string}
       */
      suggested_depth: 'quick' | 'standard' | 'deep';
    };
    /** ReviewSummary */
    ReviewSummary: {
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
       * Kind
       * @enum {string}
       */
      kind:
        | 'roadmap'
        | 'roadmap_action'
        | 'milestone_checkin'
        | 'outcome_observation';
      /**
       * Revision
       * Format: uuid
       */
      revision: string;
      /**
       * Version
       * @default 1
       * @constant
       */
      version: 1;
    };
    /** ReviewWorkspace */
    ReviewWorkspace: {
      anchor: components['schemas']['CommitmentView'] | null;
      /** Anchor Is Current Selection */
      anchor_is_current_selection: boolean;
      /** Case Version */
      case_version: number;
      /**
       * Checked At
       * Format: date-time
       */
      checked_at: string;
      /** Commitments */
      commitments: components['schemas']['CommitmentSummary'][];
      detail: components['schemas']['ReviewDetail'] | null;
      existing_plan?: components['schemas']['ReviewDetail'] | null;
      /** History */
      history: components['schemas']['ReviewSummary'][];
      /** Notice */
      notice: string;
      outcomes: components['schemas']['OutcomeReview'];
      /**
       * Projection Version
       * @default 4b-1.0
       * @constant
       */
      projection_version: '4b-1.0';
      /**
       * Revision
       * Format: uuid
       */
      revision: string;
    };
    /** RiskDelta */
    RiskDelta: {
      /** After */
      after: string | null;
      /** Before */
      before: string | null;
      /**
       * Change
       * @enum {string}
       */
      change: 'added' | 'removed' | 'changed' | 'unchanged' | 'unknown';
      /** Field */
      field: string;
    };
    /** RoadmapAction */
    RoadmapAction: {
      access_class: components['schemas']['AccessClass'];
      /** Acknowledged Risks */
      acknowledged_risks: boolean;
      /**
       * Action
       * @enum {string}
       */
      action: 'confirm' | 'approve' | 'reconsider';
      /** Allowed Roles */
      allowed_roles: components['schemas']['Role'][];
      /** Approval */
      approval?: null;
      /**
       * Assembled By
       * @default documentation_steward_deterministic_v1
       * @constant
       */
      assembled_by: 'documentation_steward_deterministic_v1';
      /** Audit Event Ids */
      audit_event_ids: string[];
      /**
       * Authority
       * @default unverified
       * @constant
       */
      authority: 'unverified';
      /**
       * Case Id
       * Format: uuid
       */
      case_id: string;
      comparison: components['schemas']['EvidenceReference'];
      confirmation: components['schemas']['EvidenceReference'] | null;
      /** Confirmed Option */
      confirmed_option: string | null;
      consent: components['schemas']['CaseConsent'];
      /**
       * Domain
       * @default decision_outcome_history
       * @constant
       */
      domain: 'decision_outcome_history';
      /**
       * Evidence Strength
       * @default illustrative
       * @constant
       */
      evidence_strength: 'illustrative';
      /**
       * Factual Support Eligible
       * @default false
       * @constant
       */
      factual_support_eligible: false;
      freshness: components['schemas']['Freshness'];
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      kind: 'roadmap_action';
      /**
       * Lifecycle
       * @default draft
       * @constant
       */
      lifecycle: 'draft';
      lineage: components['schemas']['CommitmentLineage'];
      /**
       * Owner Id
       * Format: uuid
       */
      owner_id: string;
      /** Owner Name */
      owner_name: string;
      plan: components['schemas']['EvidenceReference'];
      /**
       * Projection Version
       * @default 4b-1.0
       * @constant
       */
      projection_version: '4b-1.0';
      /** Reason */
      reason: string;
      /**
       * Related Record Ids
       * @default []
       */
      related_record_ids: string[];
      /** Retention Basis */
      retention_basis: string;
      /**
       * Revision
       * Format: uuid
       */
      revision: string;
      /** Risk Hash */
      risk_hash: string;
      /**
       * Schema Version
       * @default 1.0
       * @constant
       */
      schema_version: '1.0';
      selection: components['schemas']['EvidenceReference'];
      source: components['schemas']['Source'];
      /**
       * Tenant Id
       * Format: uuid
       */
      tenant_id: string;
      /** Title */
      title: string;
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
    /** RoadmapActionCreate */
    RoadmapActionCreate: {
      /**
       * Acknowledged Risks
       * @default false
       */
      acknowledged_risks: boolean;
      /**
       * Action
       * @enum {string}
       */
      action: 'confirm' | 'approve' | 'reconsider';
      confirmation?: components['schemas']['EvidenceReference'] | null;
      /** Confirmed Option */
      confirmed_option?: string | null;
      /** Expected Case Version */
      expected_case_version: number;
      /**
       * Expected Revision
       * Format: uuid
       */
      expected_revision: string;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      /** Reason */
      reason: string;
      /** Risk Hash */
      risk_hash: string;
    };
    /** RoadmapCreate */
    RoadmapCreate: {
      data: components['schemas']['RoadmapData'];
      /** Expected Case Version */
      expected_case_version: number;
      /**
       * Expected Revision
       * Format: uuid
       */
      expected_revision: string;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      previous_plan?: components['schemas']['EvidenceReference'] | null;
      /** Reason */
      reason: string;
      selection: components['schemas']['EvidenceReference'];
    };
    /** RoadmapData */
    RoadmapData: {
      /**
       * Acknowledged Illustrative
       * @constant
       */
      acknowledged_illustrative: true;
      /**
       * Milestones
       * @default []
       */
      milestones: components['schemas']['Milestone'][];
      /**
       * Resources
       * @default []
       */
      resources: components['schemas']['PlanResource'][];
      /**
       * Review At
       * Format: date-time
       */
      review_at: string;
      risk?: components['schemas']['PlanRisk'];
      /** Title */
      title: string;
    };
    /** RoadmapRecord */
    RoadmapRecord: {
      access_class: components['schemas']['AccessClass'];
      /** Allowed Roles */
      allowed_roles: components['schemas']['Role'][];
      /** Approval */
      approval?: null;
      /**
       * Assembled By
       * @default documentation_steward_deterministic_v1
       * @constant
       */
      assembled_by: 'documentation_steward_deterministic_v1';
      /** Audit Event Ids */
      audit_event_ids: string[];
      /**
       * Authority
       * @default unverified
       * @constant
       */
      authority: 'unverified';
      /**
       * Case Id
       * Format: uuid
       */
      case_id: string;
      comparison: components['schemas']['EvidenceReference'];
      consent: components['schemas']['CaseConsent'];
      data: components['schemas']['RoadmapData'];
      /**
       * Domain
       * @default decision_outcome_history
       * @constant
       */
      domain: 'decision_outcome_history';
      /**
       * Evidence Strength
       * @default illustrative
       * @constant
       */
      evidence_strength: 'illustrative';
      /**
       * Factual Support Eligible
       * @default false
       * @constant
       */
      factual_support_eligible: false;
      freshness: components['schemas']['Freshness'];
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      kind: 'roadmap';
      /**
       * Lifecycle
       * @default draft
       * @constant
       */
      lifecycle: 'draft';
      lineage: components['schemas']['CommitmentLineage'];
      /** Missing Information */
      missing_information: string[];
      /**
       * Owner Id
       * Format: uuid
       */
      owner_id: string;
      /** Owner Name */
      owner_name: string;
      previous_plan: components['schemas']['EvidenceReference'] | null;
      /**
       * Projection Version
       * @default 4b-1.0
       * @constant
       */
      projection_version: '4b-1.0';
      /** Reason */
      reason: string;
      /**
       * Related Record Ids
       * @default []
       */
      related_record_ids: string[];
      /** Retention Basis */
      retention_basis: string;
      /**
       * Revision
       * Format: uuid
       */
      revision: string;
      /** Risk Delta */
      risk_delta: components['schemas']['RiskDelta'][];
      /** Risk Hash */
      risk_hash: string;
      /**
       * Root Id
       * Format: uuid
       */
      root_id: string;
      /**
       * Schema Version
       * @default 1.0
       * @constant
       */
      schema_version: '1.0';
      selection: components['schemas']['EvidenceReference'];
      source: components['schemas']['Source'];
      /**
       * Tenant Id
       * Format: uuid
       */
      tenant_id: string;
      /** Title */
      title: string;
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
    /**
     * Role
     * @enum {string}
     */
    Role: 'viewer' | 'analyst' | 'steward' | 'auditor';
    /** RoleActivity */
    RoleActivity: {
      /**
       * Attempts
       * @default 0
       */
      attempts: number;
      /**
       * Cost Microusd
       * @default 0
       */
      cost_microusd: number;
      /**
       * Message
       * @default Waiting for its bounded turn
       */
      message: string;
      /**
       * Round Number
       * @default 1
       */
      round_number: number;
      specialist: components['schemas']['Specialist'];
      /**
       * Status
       * @default queued
       * @enum {string}
       */
      status:
        | 'queued'
        | 'running'
        | 'retrying'
        | 'completed'
        | 'failed'
        | 'timed_out'
        | 'budget_exhausted'
        | 'cancelled'
        | 'blocked'
        | 'interrupted';
      /**
       * Token Units
       * @default 0
       */
      token_units: number;
    };
    /** RubricCreate */
    RubricCreate: {
      /** Adequacy Statement */
      adequacy_statement: string;
      /** Comprehension Margin */
      comprehension_margin?: string | null;
      /** Expected Case Version */
      expected_case_version: number;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      /**
       * Minimum Fixture Cases
       * @default 10
       */
      minimum_fixture_cases: number;
      /** Reason */
      reason: string;
      /** Timing Margin */
      timing_margin?: string | null;
      /** Title */
      title: string;
      /**
       * Uncertainty Method
       * @default descriptive_only_no_sampling_inference
       * @constant
       */
      uncertainty_method: 'descriptive_only_no_sampling_inference';
    };
    /** RubricData */
    RubricData: {
      /** Adequacy Statement */
      adequacy_statement: string;
      /** Comprehension Margin */
      comprehension_margin: string | null;
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      kind: 'rubric';
      /** Minimum Fixture Cases */
      minimum_fixture_cases: number;
      /**
       * Real Sample Adequacy
       * @default unverified
       * @constant
       */
      real_sample_adequacy: 'unverified';
      /** Timing Margin */
      timing_margin: string | null;
      /** Title */
      title: string;
      /** Uncertainty Method */
      uncertainty_method: string;
      /**
       * Version Name
       * @default manual-fixture-rubric-1.0
       * @constant
       */
      version_name: 'manual-fixture-rubric-1.0';
    };
    /** RunLimits */
    RunLimits: {
      /**
       * Concurrency
       * @default 2
       */
      concurrency: number;
      /**
       * Cost Microusd
       * @default 40000
       */
      cost_microusd: number;
      /**
       * Duration Ms
       * @default 10000
       */
      duration_ms: number;
      /**
       * Token Units
       * @default 32768
       */
      token_units: number;
    };
    /** SaveAdvisorPlan */
    SaveAdvisorPlan: {
      /**
       * Expected Version
       * @default 0
       */
      expected_version: number;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      input: components['schemas']['AdvisorInput'];
      /** Preview Digest */
      preview_digest: string;
      /** Reason */
      reason: string;
    };
    /** SavedMetric */
    SavedMetric: {
      /** Applicability */
      applicability: string;
      calculation: components['schemas']['EvidenceReference'];
      /** Metric */
      metric: string;
      /** Unit */
      unit: string;
      /** Value */
      value: string;
    };
    /** SavedPlanningContext */
    SavedPlanningContext: {
      case: components['schemas']['EvidenceReference'];
      /** Memory */
      memory: components['schemas']['PlanningEvidence'][];
      /** Selected Fields */
      selected_fields: components['schemas']['CaseField'][];
      /** Title */
      title: string;
      /**
       * Updated At
       * Format: date-time
       */
      updated_at: string;
      /** User Correction */
      user_correction: string | null;
      /**
       * User Currentness Confirmation
       * @default true
       * @constant
       */
      user_currentness_confirmation: true;
      values: components['schemas']['Understanding'];
    };
    /** ScheduledPhase */
    ScheduledPhase: {
      /**
       * Phase
       * @enum {string}
       */
      phase: 'initial_risk' | 'preparation' | 'verifier' | 'advisor';
      /** Round Number */
      round_number: number;
      /** Specialists */
      specialists: components['schemas']['Specialist'][];
    };
    /** ScoredOption */
    ScoredOption: {
      /** Name */
      name: string;
      /** Scores */
      scores: string[];
    };
    /** ScoreGroup */
    ScoreGroup: {
      /** Brier */
      brier?: string | null;
      /**
       * Cohort
       * @enum {string}
       */
      cohort: 'original' | 'revised';
      context: components['schemas']['Units'];
      /** Denominator */
      denominator: number;
      /** Mae */
      mae?: string | null;
      /**
       * Method
       * @enum {string}
       */
      method: 'brier' | 'mae_rmse';
      /** Metric */
      metric: string;
      /** N */
      n: number;
      /** Population */
      population: string;
      /** Resolution Rule */
      resolution_rule: string;
      /** Rmse */
      rmse?: string | null;
    };
    /** ScoreRow */
    ScoreRow: {
      /** Available At */
      available_at?: string | null;
      context?: components['schemas']['Units'] | null;
      /** Entered At */
      entered_at?: string | null;
      /** Event Time */
      event_time?: string | null;
      /** Exclusion */
      exclusion: string | null;
      /** External Changes */
      external_changes?: string | null;
      forecast: components['schemas']['EvidenceReference'];
      /** Implementation Deviations */
      implementation_deviations?: string | null;
      /** Issued At */
      issued_at?: string | null;
      /** Metric */
      metric?: string | null;
      observation?: components['schemas']['EvidenceReference'] | null;
      /** Outcome */
      outcome?: string | null;
      /** Point */
      point?: string | null;
      /** Population */
      population?: string | null;
      /**
       * Scored
       * @default false
       */
      scored: boolean;
      selection?: components['schemas']['EvidenceReference'] | null;
      /** State */
      state: string;
      /** Target End */
      target_end?: string | null;
      /** Target Start */
      target_start?: string | null;
    };
    /** SecurityEvent */
    SecurityEvent: {
      /** Action */
      action: string;
      /** Actor Id */
      actor_id: string | null;
      /** Affected Session Id */
      affected_session_id?: string | null;
      /** Affected User Id */
      affected_user_id?: string | null;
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
      /** Reason */
      reason: string;
      /** Session Id */
      session_id?: string | null;
      /** Target Id */
      target_id?: string | null;
      /** Target Version */
      target_version?: number | null;
      /**
       * Version
       * @default 1
       * @constant
       */
      version: 1;
    };
    /** SelectionCreate */
    SelectionCreate: {
      /** Expected Case Version */
      expected_case_version: number;
      /**
       * Expected Comparison Version
       * @constant
       */
      expected_comparison_version: 1;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      /** Option */
      option: string;
      /** Reason */
      reason: string;
    };
    /** SelectionRecord */
    SelectionRecord: {
      access_class: components['schemas']['AccessClass'];
      /** Allowed Roles */
      allowed_roles: components['schemas']['Role'][];
      /** Approval */
      approval?: null;
      /**
       * Assembled By
       * @default documentation_steward_deterministic_v1
       * @constant
       */
      assembled_by: 'documentation_steward_deterministic_v1';
      /** Audit Event Ids */
      audit_event_ids: string[];
      /**
       * Authority
       * @default unverified
       * @constant
       */
      authority: 'unverified';
      /**
       * Case Id
       * Format: uuid
       */
      case_id: string;
      comparison: components['schemas']['EvidenceReference'];
      consent: components['schemas']['CaseConsent'];
      /** Differed From Recommendation */
      differed_from_recommendation: boolean;
      /**
       * Domain
       * @default decision_outcome_history
       * @constant
       */
      domain: 'decision_outcome_history';
      /**
       * Evidence Strength
       * @default illustrative
       * @constant
       */
      evidence_strength: 'illustrative';
      /**
       * Factual Support Eligible
       * @default false
       * @constant
       */
      factual_support_eligible: false;
      freshness: components['schemas']['Freshness'];
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      kind: 'selection';
      /**
       * Lifecycle
       * @default draft
       * @constant
       */
      lifecycle: 'draft';
      lineage: components['schemas']['CommitmentLineage'];
      /** Option */
      option: string;
      /**
       * Owner Id
       * Format: uuid
       */
      owner_id: string;
      /** Owner Name */
      owner_name: string;
      previous_selection?: components['schemas']['EvidenceReference'] | null;
      /**
       * Projection Version
       * @default 4a-1.0
       * @constant
       */
      projection_version: '4a-1.0';
      /** Reason */
      reason: string;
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
    /** SessionView */
    SessionView: {
      /** Absolute Expires */
      absolute_expires?: string | null;
      active_membership?: components['schemas']['Membership'] | null;
      /** Csrf */
      csrf?: string | null;
      /** Display Name */
      display_name?: string | null;
      /** Idle Expires */
      idle_expires?: string | null;
      /**
       * Management
       * @default false
       */
      management: boolean;
      /**
       * Memberships
       * @default []
       */
      memberships: components['schemas']['Membership'][];
      /**
       * Mode
       * @enum {string}
       */
      mode: 'local_demo' | 'local_authenticated';
      /**
       * Recovery
       * @default Local fictional issuer only; no password/MFA/account recovery service configured.
       */
      recovery: string;
      /** Session Id */
      session_id?: string | null;
      /**
       * Status
       * @enum {string}
       */
      status: 'anonymous' | 'pending' | 'active';
      /** User Id */
      user_id?: string | null;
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
    /**
     * Specialist
     * @enum {string}
     */
    Specialist:
      | 'evidence_librarian'
      | 'quantitative_analyst'
      | 'business_analyst'
      | 'risk_advocate'
      | 'decision_planner'
      | 'verifier'
      | 'advisor'
      | 'domain_sme'
      | 'adversarial_reviewer'
      | 'geopolitical_analyst';
    /** SpecialistDefinition */
    SpecialistDefinition: {
      /** Domains */
      domains: components['schemas']['ContextDomain'][];
      /**
       * Failure Policy
       * @enum {string}
       */
      failure_policy: 'stop' | 'continue_partial';
      id: components['schemas']['Specialist'];
      /**
       * @default {
       *       "cost_microusd": 4096,
       *       "retries": 1,
       *       "timeout_ms": 1000,
       *       "token_units": 4096
       *     }
       */
      limits: components['schemas']['MemberLimits'];
      /** Name */
      name: string;
      /** Purpose */
      purpose: string;
      /** Required */
      required: boolean;
      /** Tools */
      tools: components['schemas']['Tool'][];
      /**
       * Version
       * @default 1.0
       * @enum {string}
       */
      version: '1.0' | '1.1';
    };
    /** SpecialistOutput */
    SpecialistOutput: {
      /**
       * Assumptions
       * @default []
       */
      assumptions: components['schemas']['ExplicitAssumption'][];
      /**
       * Calculations
       * @default []
       */
      calculations: components['schemas']['CalculationCitation'][];
      /**
       * Claims
       * @default []
       */
      claims: components['schemas']['FactualClaim'][];
      /**
       * Counterarguments
       * @default []
       */
      counterarguments: components['schemas']['CouncilNote'][];
      /**
       * Explanation
       * @default simulated_structured_review
       * @constant
       */
      explanation: 'simulated_structured_review';
      /**
       * Next Actions
       * @default []
       */
      next_actions: components['schemas']['CouncilNote'][];
      /**
       * Registry Version
       * @default 1.0
       * @enum {string}
       */
      registry_version: '1.0' | '1.1';
      /**
       * Schema Version
       * @default 1.0
       * @constant
       */
      schema_version: '1.0';
      specialist: components['schemas']['Specialist'];
      /**
       * Uncertainties
       * @default []
       */
      uncertainties: components['schemas']['CouncilNote'][];
    };
    /** SplitCreate */
    SplitCreate: {
      /**
       * As Of
       * Format: date-time
       */
      as_of: string;
      /**
       * Baseline
       * @default last_observed
       * @enum {string}
       */
      baseline: 'last_observed' | 'past_base_rate' | 'constant';
      /** Constant */
      constant?: string | null;
      dataset: components['schemas']['EvidenceReference'];
      /**
       * Development End
       * Format: date-time
       */
      development_end: string;
      /**
       * Embargo Hours
       * @default 0
       */
      embargo_hours: number;
      /** Expected Case Version */
      expected_case_version: number;
      /**
       * Final Start
       * Format: date-time
       */
      final_start: string;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      /** Reason */
      reason: string;
    };
    /** SplitData */
    SplitData: {
      /**
       * As Of
       * Format: date-time
       */
      as_of: string;
      /** Baseline */
      baseline: string;
      /** Constant */
      constant: string | null;
      dataset: components['schemas']['EvidenceReference'];
      /**
       * Development End
       * Format: date-time
       */
      development_end: string;
      /** Embargo Hours */
      embargo_hours: number;
      /**
       * Final Period Policy
       * @default never_fit_on_validation_or_final
       * @constant
       */
      final_period_policy: 'never_fit_on_validation_or_final';
      /**
       * Final Start
       * Format: date-time
       */
      final_start: string;
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      kind: 'split';
      /**
       * Preprocessing
       * @default identity_no_imputation_no_tuning
       * @constant
       */
      preprocessing: 'identity_no_imputation_no_tuning';
    };
    /** StartCouncil */
    StartCouncil: {
      /**
       * Approved
       * @constant
       */
      approved: true;
      /** Expected Team Version */
      expected_team_version: number;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      /** Reason */
      reason: string;
    };
    /** TeamMember */
    TeamMember: {
      /**
       * Focus
       * @default Review the selected fictional scenario within this role's limits
       */
      focus: string;
      /**
       * @default {
       *       "cost_microusd": 4096,
       *       "retries": 1,
       *       "timeout_ms": 1000,
       *       "token_units": 4096
       *     }
       */
      limits: components['schemas']['MemberLimits'];
      /**
       * Registry Version
       * @default 1.0
       * @enum {string}
       */
      registry_version: '1.0' | '1.1';
      /**
       * Simulation
       * @default normal
       * @enum {string}
       */
      simulation:
        | 'normal'
        | 'slow'
        | 'fail'
        | 'transient_once'
        | 'timeout'
        | 'budget_exhausted'
        | 'unsupported_claim'
        | 'forged_citation'
        | 'synthetic_claim'
        | 'unlabeled_assumption'
        | 'unlineaged_number'
        | 'prompt_injection'
        | 'advisor_reintroduction';
      specialist: components['schemas']['Specialist'];
    };
    /** TeamPlan */
    TeamPlan: {
      adaptive?: components['schemas']['AdaptiveReview'] | null;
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
       * @default {
       *       "concurrency": 2,
       *       "cost_microusd": 40000,
       *       "duration_ms": 10000,
       *       "token_units": 32768
       *     }
       */
      limits: components['schemas']['RunLimits'];
      /** Members */
      members: components['schemas']['TeamMember'][];
      /**
       * Owner Id
       * Format: uuid
       */
      owner_id: string;
      /** Previous Run Id */
      previous_run_id?: string | null;
      producing_configuration?:
        components['schemas']['DemoConfigurationPin'] | null;
      /** Reason */
      reason: string;
      /**
       * Registry Version
       * @default 1.0
       * @enum {string}
       */
      registry_version: '1.0' | '1.1';
      schedule?: components['schemas']['ReviewSchedule'] | null;
      /**
       * Schema Version
       * @default 3.0
       * @enum {string}
       */
      schema_version: '3.0' | '4.0';
      snapshot: components['schemas']['CouncilSnapshot'];
      /**
       * Tenant Id
       * Format: uuid
       */
      tenant_id: string;
      /** Version */
      version: number;
      /**
       * Workspace Id
       * Format: uuid
       */
      workspace_id: string;
    };
    /** TeamUpdate */
    TeamUpdate: {
      adaptive?: components['schemas']['AdaptiveReview'] | null;
      /** Expected Version */
      expected_version: number;
      limits: components['schemas']['RunLimits'];
      /** Members */
      members: components['schemas']['TeamMember'][];
      /** Reason */
      reason: string;
    };
    /**
     * Tool
     * @enum {string}
     */
    Tool: 'read_case' | 'read_selected_evidence' | 'read_selected_calculations';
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
    /** UnblindCreate */
    UnblindCreate: {
      /** Expected Case Version */
      expected_case_version: number;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      pair: components['schemas']['EvidenceReference'];
      /** Reason */
      reason: string;
    };
    /** UnblindData */
    UnblindData: {
      /** Assignment Nonce */
      assignment_nonce: string;
      /** Comparator Version */
      comparator_version: string;
      /** Gates */
      gates: components['schemas']['GateState'][];
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      kind: 'unblind';
      /** Mapping */
      mapping: [string, string];
      /** Metrics */
      metrics: components['schemas']['EvaluationMetric'][];
      pair: components['schemas']['EvidenceReference'];
      /** Ratings */
      ratings: [
        components['schemas']['EvidenceReference'],
        components['schemas']['EvidenceReference'],
      ];
      /** Response Ids */
      response_ids: [string, string];
      /** Seed */
      seed: number;
    };
    /** Understanding */
    Understanding: {
      /**
       * Assumptions
       * @default []
       */
      assumptions: string[];
      /**
       * Constraints
       * @default []
       */
      constraints: string[];
      /** Goal */
      goal?: string | null;
      /** Question */
      question?: string | null;
      /** Timing */
      timing?: string | null;
      /**
       * Uncertainties
       * @default []
       */
      uncertainties: string[];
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
    /** UserChange */
    UserChange: {
      /** Enabled */
      enabled: boolean;
      /** Expected Version */
      expected_version: number;
      /** Reason */
      reason: string;
      /**
       * User Id
       * Format: uuid
       */
      user_id: string;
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
    /** VerificationIssue */
    VerificationIssue: {
      /**
       * Code
       * @enum {string}
       */
      code:
        | 'invalid_contract'
        | 'unsupported_claim'
        | 'forged_citation'
        | 'ineligible_evidence'
        | 'unlabeled_assumption'
        | 'unlineaged_number'
        | 'advisor_reintroduction'
        | 'scope_denied';
      /** Item Id */
      item_id?: string | null;
      /** Message */
      message: string;
      specialist: components['schemas']['Specialist'];
    };
    /** VerificationReport */
    VerificationReport: {
      /**
       * Checked At
       * Format: date-time
       */
      checked_at: string;
      /**
       * Issues
       * @default []
       */
      issues: components['schemas']['VerificationIssue'][];
      /** Passed */
      passed: boolean;
      /**
       * Policy Version
       * @default business-1.3
       * @constant
       */
      policy_version: 'business-1.3';
    };
    /** @enum {string} */
    VerificationStatus:
      'not_started' | 'running' | 'passed' | 'failed' | 'interrupted';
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
       */
      demo: boolean;
      /** Name */
      name: string;
      role: components['schemas']['Role'];
      /**
       * Storage Mode
       * @default memory
       * @enum {string}
       */
      storage_mode: 'memory' | 'sqlite';
      /** Storage Schema */
      storage_schema?: number | null;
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
    /** WorkspaceSelection */
    WorkspaceSelection: {
      /**
       * Expected Session Id
       * Format: uuid
       */
      expected_session_id: string;
      /**
       * Membership Id
       * Format: uuid
       */
      membership_id: string;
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
  listing_api_advisor_plans_get: {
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
          'application/json': components['schemas']['AdvisorPlanSummary'][];
        };
      };
    };
  };
  create_api_advisor_plans_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['SaveAdvisorPlan'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AdvisorPlan'];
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
  get_api_advisor_plans__plan_id__get: {
    parameters: {
      query?: {
        version?: number | null;
      };
      header?: never;
      path: {
        plan_id: string;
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
          'application/json': components['schemas']['AdvisorPlan'];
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
  revise_api_advisor_plans__plan_id__put: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        plan_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['SaveAdvisorPlan'];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AdvisorPlan'];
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
  approve_api_advisor_plans__plan_id__approval_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        plan_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ApproveAdvisorPlan'];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AdvisorPlan'];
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
  preview_api_advisor_preview_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['AdvisorInput'];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AdvisorProposal'];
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
  login_api_auth_login_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['AccountAction'];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': {
            [key: string]: string;
          };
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
  logout_api_auth_logout_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['AccountAction'];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': {
            [key: string]: string;
          };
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
  logout_all_api_auth_logout_all_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['AccountAction'];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': {
            [key: string]: string;
          };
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
  management_api_auth_management_get: {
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
          'application/json': components['schemas']['ManagementView'];
        };
      };
    };
  };
  membership_api_auth_memberships_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['MembershipChange'];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Membership'];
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
  session_api_auth_session_get: {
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
          'application/json': components['schemas']['SessionView'];
        };
      };
    };
  };
  user_api_auth_users_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['UserChange'];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['LocalUser'];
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
  workspace_api_auth_workspace_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['WorkspaceSelection'];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['SessionView'];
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
  history_api_cases__case_id__commitments_get: {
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
          'application/json': components['schemas']['CommitmentSummary'][];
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
  inspect_api_cases__case_id__commitments__record_id__get: {
    parameters: {
      query?: never;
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
          'application/json': components['schemas']['CommitmentView'];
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
  comparison_api_cases__case_id__comparisons_post: {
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
        'application/json': components['schemas']['ComparisonCreate'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CommitmentView'];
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
  select_api_cases__case_id__comparisons__comparison_id__selections_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
        comparison_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['SelectionCreate'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CommitmentView'];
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
  registry_api_cases__case_id__council_registry_get: {
    parameters: {
      query?: {
        adaptive?: boolean;
      };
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
          'application/json': components['schemas']['CouncilRegistry'];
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
  runs_api_cases__case_id__council_runs_get: {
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
          'application/json': components['schemas']['CouncilRunView'][];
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
  run_api_cases__case_id__council_runs__run_id__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
        run_id: string;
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
          'application/json': components['schemas']['CouncilRunView'];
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
  cancel_api_cases__case_id__council_runs__run_id__cancel_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
        run_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['CancelCouncil'];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CouncilRunView'];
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
  events_api_cases__case_id__council_runs__run_id__events_get: {
    parameters: {
      query?: {
        after?: number;
      };
      header?: never;
      path: {
        case_id: string;
        run_id: string;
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
          'application/json': components['schemas']['CouncilEvent'][];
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
  teams_api_cases__case_id__council_teams_get: {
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
          'application/json': components['schemas']['TeamPlan'][];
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
  propose_api_cases__case_id__council_teams_post: {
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
        'application/json': components['schemas']['ProposalInput'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['TeamPlan'];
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
  team_api_cases__case_id__council_teams__team_id__get: {
    parameters: {
      query?: {
        version?: number | null;
      };
      header?: never;
      path: {
        case_id: string;
        team_id: string;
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
          'application/json': components['schemas']['TeamPlan'];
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
  revise_api_cases__case_id__council_teams__team_id__put: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
        team_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['TeamUpdate'];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['TeamPlan'];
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
  start_api_cases__case_id__council_teams__team_id__runs_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
        team_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['StartCouncil'];
      };
    };
    responses: {
      /** @description Successful Response */
      202: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CouncilRunView'];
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
  workspace_api_cases__case_id__evaluations_get: {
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
          'application/json': components['schemas']['EvaluationWorkspace'];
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
  activate_api_cases__case_id__evaluations_activations_post: {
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
        'application/json': components['schemas']['ActivationCreate'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['EvaluationView'];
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
  configuration_api_cases__case_id__evaluations_configurations_post: {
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
        'application/json': components['schemas']['ConfigurationCreate'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['EvaluationView'];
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
  dataset_api_cases__case_id__evaluations_datasets_post: {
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
        'application/json': components['schemas']['DatasetCreate'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['EvaluationView'];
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
  pair_api_cases__case_id__evaluations_pairs_post: {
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
        'application/json': components['schemas']['PairCreate'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['EvaluationView'];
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
  rating_api_cases__case_id__evaluations_ratings_post: {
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
        'application/json': components['schemas']['RatingCreate'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['EvaluationView'];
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
  read_api_cases__case_id__evaluations_records__record_id__get: {
    parameters: {
      query?: never;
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
          'application/json': components['schemas']['EvaluationView'];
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
  report_api_cases__case_id__evaluations_reports_post: {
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
        'application/json': components['schemas']['ReportCreate'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['EvaluationView'];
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
  rubric_api_cases__case_id__evaluations_rubrics_post: {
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
        'application/json': components['schemas']['RubricCreate'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['EvaluationView'];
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
  split_api_cases__case_id__evaluations_splits_post: {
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
        'application/json': components['schemas']['SplitCreate'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['EvaluationView'];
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
  unblind_api_cases__case_id__evaluations_unblindings_post: {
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
        'application/json': components['schemas']['UnblindCreate'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['EvaluationView'];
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
  observe_api_cases__case_id__observations_post: {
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
        'application/json': components['schemas']['ObservationCreate'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ReviewDetail'];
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
  workspace_api_cases__case_id__review_get: {
    parameters: {
      query?: {
        anchor_id?: string | null;
        record_id?: string | null;
      };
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
          'application/json': components['schemas']['ReviewWorkspace'];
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
  history_api_cases__case_id__review_records__record_id__get: {
    parameters: {
      query?: never;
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
          'application/json': components['schemas']['ReviewDetail'];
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
  draft_api_cases__case_id__roadmaps_post: {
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
        'application/json': components['schemas']['RoadmapCreate'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ReviewDetail'];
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
  action_api_cases__case_id__roadmaps__plan_id__actions_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
        plan_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['RoadmapActionCreate'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ReviewDetail'];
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
  checkin_api_cases__case_id__roadmaps__plan_id__check_ins_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
        plan_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['CheckinCreate'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ReviewDetail'];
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
  forecast_api_cases__case_id__selections__selection_id__forecasts_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        case_id: string;
        selection_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ForecastCreate'];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CommitmentView'];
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
