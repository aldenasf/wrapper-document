


// format: { app@feature-key: [access1,access2,access3]
// example: { 'iam@user-management': ['read', 'write', 'approve', ...], ... }
export const checkAccess = (rules: Record<string, string[]>, role?: typeRole) => {
  if (!Object.keys(rules)?.length) return 'rules-empty';
  for (const [ruleFeature, ruleAccesses] of Object.entries(rules)) {
    for (const ruleAccess of ruleAccesses) {
      if (role?.permissions?.[ruleFeature]?.includes(ruleAccess)) {
        return ruleFeature;
      }
    }
  }
  return '';
};



export function getCurrentMenu(menus: typeMenus, pathNames: string[], userAuthed?: typeUserAuthed) {
  const appCode = typeof window !== 'undefined' ? window.__app?.appCode : undefined;
  const role = userAuthed?.roles?.[appCode ?? ''];
  let rules: Record<string, string[]> | undefined = undefined;
  let isCurrent = false;
  const currentMenu = menus?.flat().find((menu) => {
    // Check active menu to get rule
    if (menu.checkIsActive?.(pathNames)) {
      rules = menu.rules;
      isCurrent = true;
    }

    // Check submenu
    for (const subMenu of (menu?.subMenus ?? [])) {
      for (const sm of (subMenu ?? [])) {
        const isCurrentSubMenu = sm.checkIsActive?.(pathNames);
        if (isCurrentSubMenu) isCurrent = true;
        if (isCurrentSubMenu && !rules) rules = sm.rules;

        if (!sm.isHide && (isCurrentSubMenu || checkAccess(sm.rules ?? {}, role))) {
          (sm as any).isEnabled = true;
        }
      }
    }

    // Get subMenu enabled then break looping flat find
    return isCurrent;
  });
  return { currentMenu, rules };
}



export function getEnabledMenu(menus: typeMenus, userAuthed?: typeUserAuthed) {
  const appCode = typeof window !== 'undefined' ? window.__app?.appCode : undefined;
  const role = userAuthed?.roles?.[appCode ?? ''];
  const newMenus = [] as typeMenus;

  for (const menu of menus) {
    const newM: any[] = [];
    for (const m of menu) {
      let isEnabled = !m.isHide && checkAccess(m.rules ?? {}, role);

      const newSubMenus: any[] = [];
      for (const subMenu of (m.subMenus ?? [])) {
        const newSM: any[] = [];
        for (const sm of subMenu) {
          if (!sm.isHide && checkAccess(sm.rules ?? {}, role)) {
            newSM.push(sm);
          }
        }
        if (newSM.length) newSubMenus.push(newSM);
      }

      if (isEnabled || newSubMenus.length) newM.push({
        ...m, subMenus: newSubMenus.length ? newSubMenus : undefined
      });
    }
    if (newM.length) newMenus.push(newM);
  }

  return newMenus;
}



export async function onLogout({ redirectTo } = { redirectTo: '/' }) {
  sessionStorage.clear();
  await fetch('/api/logout', { method: 'POST' });
  if (redirectTo) setTimeout(() => window.location.href = redirectTo, 300);
}