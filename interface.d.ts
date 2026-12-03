interface typeSubMenu {
  type?: 'tab' | 'dropdown' | 'all'
  isHide?: boolean;
  label: any;
  href?: string;
  checkIsActive?: (pathNames: Array<string>) => boolean;
  rules?: Record<string, string[]>;
}

type typeMenus = Array<Array<{
  isHide?: boolean;
  label?: string;
  href?: string;
  checkIsActive?: (pathNames: Array<string>) => boolean;
  /**
   * Format: { "feature-code@app": ["read", "create", "delete"] }
   */
  rules?: Record<string, Array<string>>;
  icon?: any;
  iconAtActive?: any;
  subMenus?: Array<Array<typeSubMenu>>;
}>>;

interface typeRole {
  user_role_id?: number;
  user_id?: number;
  role_id?: number;
  name?: string;
  code?: string;
  /**
   * Format: { "feature-code@app": ["read", "create", "delete"] }
   */
  permissions?: Record<string, Array<string>>;
}

interface typeUserAuthed {
  id?: number;
  username?: string;
  uuid?: string;
  name?: string;
  user_type?: string;
  others?: Record<string, any>;
  roles?: Record<string, typeRole>;

  // FE requirtment
  // authStatus?: 'unauthed' | 'authed' | 'invalid-auth';
  statusCode?: (number & {}) | 200 | 203 | 401 | 403
}

interface typeApp {
  code: string;
  className?: string;
  icon: any;
  label: string;
  description?: string;
  status?: 'ready' | 'dev' | 'queue';
}

interface Window {
  __app?: {
    appCode?: string;
    entity?: any;
    [key: string]: any;
  };
  __selectedOptions: Record<string, any>
}