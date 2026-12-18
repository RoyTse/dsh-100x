/**
 * `dsh-100x` browser half.
 *
 * Renders the "Review model" form on the bundle's own Plugins page through
 * `plugins.bundle.config`. The form subscribes to the Host entry's settings
 * namespace (`100x-config`) with `configForms`, offers the routes advertised by
 * DSH's model catalog, and saves the provider and model atomically with the
 * page's revision fence. The Host half mirrors the accepted route into 100x.
 */
window.__ModuleLoader__.load({
  id: 'dsh-100x',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Dictionary namespace owned by this plugin. */
    const NS = 'dsh100x'
    /** Loader row id / settings namespace of the Host plugin entry. */
    const ENTRY_NS = '100x-config'
    /** Bundle package name; the key of the `plugins.bundle.config` entry. */
    const PACKAGE = 'dsh-100x'
    /** Provider and model IDs accepted by the Host schema. */
    const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._/@:+-]*$/

    const en = {
      title: 'Review model',
      description: 'Two agents share a 100x run: the builder writes the work in this main thread, and a fresh judge subagent reviews it. Saving writes the review roles into the 100x configuration; the next review uses the selected judge.',
      builderTitle: 'Builder (this main thread)',
      builderBadge: 'Read-only',
      builderDesc: 'The first agent. It builds and answers the judge in the main DSH thread; its recorded role is shown here but the thread model is not switched from this page.',
      builderProvider: 'Builder provider',
      builderModel: 'Builder model',
      provider: 'Provider',
      providerHint: 'The DSH provider that hosts the judge subagent (subagent.provider).',
      model: 'Model',
      modelHint: 'The model ID used for reviews under this provider (subagent.model).',
      fallbackTitle: 'Backup judge',
      fallbackHint: 'Only starts when the primary judge cannot start. The backup may use another provider; both its provider and model must be allowed for subagents.',
      fallbackProvider: 'Backup provider',
      fallbackProviderHint: 'Can differ from the primary judge. Choose Follow primary to track the primary provider.',
      fallbackModel: 'Backup model',
      fallbackModelHint: 'The model to try as backup. Choose None (leave empty when typing) for no backup judge.',
      followPrimaryProvider: 'Follow the primary provider ({provider})',
      followPrimaryShort: 'Follow primary',
      noFallback: 'None (no backup judge)',
      noFallbackOption: 'This backup provider has no usable model allowed for subagents. Pick another backup provider, allow a model for it in Subagent settings, or set the backup to None.',
      sameAsPrimary: 'same as the primary judge',
      fallbackSameAsPrimary: 'The backup judge cannot be the exact same route as the primary judge. Choose another provider or model, or set it to None.',
      manual: 'Enter IDs manually',
      catalog: 'Choose from the model catalog',
      catalogLoading: 'Loading the DSH model catalog…',
      catalogError: 'The model catalog is unavailable. Enter the provider and model IDs manually.',
      retry: 'Retry',
      notInCatalog: 'not in the current catalog',
      notAllowed: 'not allowed for subagents',
      noModels: 'No models listed for this provider',
      save: 'Save',
      saving: 'Saving…',
      saved: 'Saved. 100x will use {provider} / {model} for its next review.',
      savedWithFallback: 'Saved. 100x will review with {provider} / {model}; if that judge cannot start it uses the backup {fallbackProvider} / {fallbackModel}.',
      failed: 'The settings page did not accept this change. Check the values and try again.',
      unsaved: 'Unsaved changes.',
      current: 'In effect: {provider} / {model}',
      currentWithFallback: 'In effect: {provider} / {model} · backup judge: {fallbackProvider} / {fallbackModel}',
      none: 'None',
      required: 'Enter both a provider and a model ID.',
      invalid: 'IDs may contain only letters, digits and . _ / @ : + -, and must start with a letter or digit.',
      routeNotAllowed: 'This route is not in the models DSH allows for subagents. Allow it in the Subagent settings first, or pick an allowed route.',
      readOnly: 'This profile does not accept configuration writes.',
      loading: 'Loading review settings…',
      unavailable: 'Review settings are not available in this profile.',
    }

    const zh = {
      title: '评审模型',
      description: '一次 100x 运行由两个智能体配合：构建者在当前主线程里写代码，评审者由每轮新开的独立子代理担任。保存后会把评审角色写入 100x 配置，下一次评审即使用所选模型。',
      builderTitle: '构建者（当前主线程）',
      builderBadge: '只读',
      builderDesc: '第一个智能体，负责在主线程里构建并回应评审。这里只展示 100x 记录的构建角色，不在本页切换主线程模型。',
      builderProvider: '构建服务商',
      builderModel: '构建模型',
      provider: '服务商',
      providerHint: '承载评审子代理的 DSH 服务商（对应 subagent 的 provider）。',
      model: '模型',
      modelHint: '该服务商下用于评审的模型 ID（对应 subagent 的 model）。',
      fallbackTitle: '备用评审',
      fallbackHint: '仅当主评审无法启动时才启用。备用评审可以换用其它服务商；其服务商和模型都必须被允许用于子代理。',
      fallbackProvider: '备用服务商',
      fallbackProviderHint: '可以与主评审不同；选择「跟随主评审」时随主评审服务商变化。',
      fallbackModel: '备用模型',
      fallbackModelHint: '备用时尝试的模型。不需要备用请选择「不使用」（手动填写时留空）。',
      followPrimaryProvider: '跟随主评审（{provider}）',
      followPrimaryShort: '跟随主评审',
      noFallback: '不使用备用评审',
      noFallbackOption: '当前备用服务商没有可用的子代理模型。请改选其它备用服务商，或先在 Subagent 设置中为该服务商增加允许的模型，也可把备用评审设为不使用。',
      sameAsPrimary: '与主评审相同',
      fallbackSameAsPrimary: '备用评审不能与主评审是同一条路由。请更换服务商或模型，或设为不使用。',
      manual: '手动填写 ID',
      catalog: '从模型目录选择',
      catalogLoading: '正在读取 DSH 模型目录…',
      catalogError: '无法读取模型目录，请手动填写服务商和模型 ID。',
      retry: '重试',
      notInCatalog: '不在当前模型目录中',
      notAllowed: '不在子代理允许的模型列表中',
      noModels: '该服务商当前没有列出的模型',
      save: '保存',
      saving: '保存中…',
      saved: '已保存。100x 的下一次评审将使用 {provider} / {model}。',
      savedWithFallback: '已保存。100x 将使用 {provider} / {model} 评审；主评审无法启动时改用备用 {fallbackProvider} / {fallbackModel}。',
      failed: '设置页未接受这次修改，请检查填写内容后重试。',
      unsaved: '有未保存的更改。',
      current: '当前生效：{provider} / {model}',
      currentWithFallback: '当前生效：{provider} / {model} · 备用评审：{fallbackProvider} / {fallbackModel}',
      none: '无',
      required: '请填写服务商和模型 ID。',
      invalid: 'ID 只能包含字母、数字及 . _ / @ : + -，且须以字母或数字开头。',
      routeNotAllowed: '该路由不在 DSH 子代理允许的模型列表中。请先在 Subagent 设置中允许它，或选择列表中已有的路由。',
      readOnly: '当前 profile 不接受配置写入。',
      loading: '正在读取评审设置…',
      unavailable: '当前 profile 不提供 100x 评审设置。',
    }

    const CSS = [
      '.dsh100x-settings{display:flex;flex-direction:column;gap:14px;color:var(--dsw-alias-label-primary);font-family:inherit;min-width:0}',
      '.dsh100x-headrow{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}',
      '.dsh100x-title{margin:0;font-size:14px;font-weight:600;line-height:1.4;color:var(--dsw-alias-label-primary)}',
      '.dsh100x-desc{margin:4px 0 0;max-width:760px;font-size:13px;line-height:1.6;color:var(--dsw-alias-label-secondary)}',
      '.dsh100x-builder{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-2)}',
      '.dsh100x-builder-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.dsh100x-builder-title{margin:0;font-size:13px;font-weight:600;line-height:1.5;color:var(--dsw-alias-label-primary)}',
      '.dsh100x-badge{display:inline-flex;align-items:center;padding:1px 7px;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1.6;white-space:nowrap}',
      '.dsh100x-readonly-row{display:flex;flex-wrap:wrap;gap:8px 20px}',
      '.dsh100x-readonly-item{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-secondary)}',
      '.dsh100x-readonly-value{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:1.6;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);border-radius:6px;padding:2px 8px;overflow-wrap:anywhere}',
      '.dsh100x-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}',
      '.dsh100x-field{display:flex;flex-direction:column;gap:6px;min-width:0}',
      '.dsh100x-fallback{display:flex;flex-direction:column;gap:8px;padding-top:12px;border-top:1px solid var(--dsw-alias-border-l1)}',
      '.dsh100x-label{font-size:13px;font-weight:500;line-height:1.5;color:var(--dsw-alias-label-primary)}',
      '.dsh100x-control{width:100%;box-sizing:border-box;height:36px;padding:0 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:1.5;outline:none;transition:border-color .15s ease}',
      '.dsh100x-control:hover:not(:disabled){border-color:var(--dsw-alias-brand-primary)}',
      '.dsh100x-control:focus-visible{border-color:var(--dsw-alias-brand-primary);outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.dsh100x-control:disabled{opacity:.55;cursor:not-allowed;background:var(--dsw-alias-bg-layer-2)}',
      'select.dsh100x-control{padding-right:8px;cursor:pointer}',
      'select.dsh100x-control:disabled{cursor:not-allowed}',
      '.dsh100x-hint{margin:0;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-secondary)}',
      '.dsh100x-link{appearance:none;border:0;background:transparent;padding:0;margin:0;color:var(--dsw-alias-brand-primary);font:inherit;font-size:12px;line-height:1.6;cursor:pointer;white-space:nowrap}',
      '.dsh100x-link:hover:not(:disabled){text-decoration:underline}',
      '.dsh100x-link:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;border-radius:4px}',
      '.dsh100x-link:disabled{opacity:.5;cursor:default}',
      '.dsh100x-foot{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding-top:12px;border-top:1px solid var(--dsw-alias-border-l1)}',
      '.dsh100x-status{flex:1 1 220px;margin:0;min-height:18px;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-secondary)}',
      '.dsh100x-status[data-tone="error"]{color:var(--dsw-alias-state-error-primary)}',
      '.dsh100x-status[data-tone="success"]{color:var(--dsw-alias-state-success-primary)}',
      '.dsh100x-save{appearance:none;display:inline-flex;align-items:center;justify-content:center;min-width:76px;padding:6px 18px;border:1px solid transparent;border-radius:8px;background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base);font:inherit;font-size:13px;font-weight:500;line-height:1.5;cursor:pointer;transition:opacity .15s ease}',
      '.dsh100x-save:hover:not(:disabled){opacity:.86}',
      '.dsh100x-save:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.dsh100x-save:disabled{opacity:.4;cursor:default}',
    ].join('\n')

    function translate(props, key, params) {
      const result = props.t === undefined ? undefined : props.t(key, params)
      return typeof result === 'string' ? result : key
    }

    function optionLabel(name, id) {
      return name !== undefined && name !== null && String(name).length > 0 && String(name) !== id
        ? `${name} (${id})`
        : id
    }

    function Styles() {
      return h('style', { dangerouslySetInnerHTML: { __html: CSS } })
    }

    /**
     * The bundle-page form. `props.settingsForm` is the live ConfigForm of the
     * `100x-config` entry supplied through the slot's `inject` callback.
     */
    function ReviewModelCard(props) {
      const settingsForm = props.settingsForm
      const remote = props.remote
      const t = (key, params) => translate(props, key, params)
      const subscribe = React.useCallback(listener => settingsForm.subscribe(listener), [settingsForm])
      const getSnapshot = React.useCallback(() => settingsForm.getSnapshot(), [settingsForm])
      const snapshot = React.useSyncExternalStore(subscribe, getSnapshot)
      const policyForm = props.policyForm
      const policySnapshot = React.useSyncExternalStore(
        React.useCallback(listener => policyForm.subscribe(listener), [policyForm]),
        React.useCallback(() => policyForm.getSnapshot(), [policyForm]))
      const value = snapshot.value ?? {}
      const hostProvider = typeof value.reviewProvider === 'string' ? value.reviewProvider.trim() : ''
      const hostModel = typeof value.reviewModel === 'string' ? value.reviewModel.trim() : ''
      const hostFallbackProviderRaw = typeof value.reviewFallbackProvider === 'string' ? value.reviewFallbackProvider.trim() : ''
      const hostFallbackProvider = hostFallbackProviderRaw.length > 0 ? hostFallbackProviderRaw : hostProvider
      const hostFallback = typeof value.reviewFallbackModel === 'string' ? value.reviewFallbackModel.trim() : ''
      const hostBuilderProvider = typeof value.builderProvider === 'string' ? value.builderProvider.trim() : ''
      const hostBuilderModel = typeof value.builderModel === 'string' ? value.builderModel.trim() : ''

      const [draftProvider, setDraftProvider] = React.useState(hostProvider)
      const [draftModel, setDraftModel] = React.useState(hostModel)
      const [draftFallbackProvider, setDraftFallbackProvider] = React.useState(hostFallbackProviderRaw)
      const [draftFallback, setDraftFallback] = React.useState(hostFallback)
      const [manual, setManual] = React.useState(false)
      const [status, setStatus] = React.useState('idle')
      const [savedRoute, setSavedRoute] = React.useState(null)
      const [catalog, setCatalog] = React.useState({ status: 'loading', groups: [] })
      const [catalogReload, setCatalogReload] = React.useState(0)
      const uid = 'dsh100x' + React.useId().replace(/[^A-Za-z0-9_-]/g, '')

      // A save or an external settings edit replaces the Host value: drop the
      // stale draft and edit the new accepted route instead.
      React.useEffect(() => {
        setDraftProvider(hostProvider)
        setDraftModel(hostModel)
        setDraftFallbackProvider(hostFallbackProviderRaw)
        setDraftFallback(hostFallback)
      }, [hostProvider, hostModel, hostFallbackProviderRaw, hostFallback, snapshot.revision])

      // Read the live model directory once per mount (and on Retry). The
      // catalog is advisory: a saved route stays selectable when absent.
      React.useEffect(() => {
        let live = true
        if (remote === undefined || remote.models === undefined) {
          setCatalog({ status: 'error', groups: [] })
          return () => { live = false }
        }
        setCatalog(current => ({ ...current, status: 'loading' }))
        Promise.resolve()
          .then(() => remote.models.catalog())
          .then(response => {
            if (!live) return
            if (response !== null && typeof response === 'object' && response.ok
              && response.value !== null && Array.isArray(response.value.groups)) {
              setCatalog({ status: 'ready', groups: response.value.groups })
            } else {
              setCatalog({ status: 'error', groups: [] })
            }
          })
          .catch(() => {
            if (live) setCatalog({ status: 'error', groups: [] })
          })
        return () => { live = false }
      }, [remote, catalogReload])

      if (snapshot.status === 'loading') {
        return h('div', { className: 'dsh100x-settings' }, h(Styles), h('p', { className: 'dsh100x-hint' }, t('loading')))
      }
      if (snapshot.status === 'unavailable') {
        return h('div', { className: 'dsh100x-settings' }, h(Styles), h('p', { className: 'dsh100x-hint' }, t('unavailable')))
      }

      const groups = catalog.groups
      const writable = snapshot.writable === true
      const failedCatalog = catalog.status === 'error'
      const manualMode = manual || failedCatalog
      const provider = draftProvider.trim()
      const model = draftModel.trim()
      const fallbackProviderChoice = draftFallbackProvider.trim()
      const fallbackProvider = fallbackProviderChoice.length > 0 ? fallbackProviderChoice : provider
      const fallback = draftFallback.trim()

      // DSH only lets a subagent start on the routes the Subagent settings
      // allowlist admits. Mirror that policy so the page never offers a route
      // the judge cannot start on. If the policy namespace is unavailable
      // (or the policy is off), fall back to the full advertised catalog.
      const policy = policySnapshot.status === 'ready' ? (policySnapshot.value ?? {}) : {}
      const allowedRoutes = policy.enabled === true && Array.isArray(policy.allowedModels)
        ? policy.allowedModels.filter(route => route !== null && typeof route === 'object'
          && typeof route.provider === 'string' && typeof route.model === 'string')
        : null
      const allowedProviders = allowedRoutes === null ? null : new Set(allowedRoutes.map(route => route.provider))
      const providerNames = new Map(groups.map(group => [group.id, group.name]))
      const modelNames = new Map()
      for (const group of groups) {
        for (const item of Array.isArray(group.models) ? group.models : []) {
          modelNames.set(group.id + '\n' + item.id, item.name)
        }
      }
      const modelsFor = providerId => {
        if (allowedRoutes !== null) {
          return [...new Set(allowedRoutes.filter(route => route.provider === providerId).map(route => route.model))]
        }
        const group = groups.find(candidate => candidate.id === providerId)
        return (group !== undefined && Array.isArray(group.models) ? group.models : []).map(item => item.id)
      }

      const providerIds = allowedRoutes !== null
        ? [...new Set(allowedRoutes.map(route => route.provider))]
        : groups.map(group => group.id)
      const allowedProviderOptions = [...new Set(providerIds)].map(id => ({ id, label: optionLabel(providerNames.get(id), id) }))
      const providerOptions = [...allowedProviderOptions]
      if (provider.length > 0 && !providerOptions.some(option => option.id === provider)) {
        const label = allowedProviders !== null && !allowedProviders.has(provider) ? t('notAllowed') : t('notInCatalog')
        providerOptions.push({ id: provider, label: `${provider} — ${label}` })
      }
      const modelOptions = modelsFor(provider).map(id => ({
        id, label: optionLabel(modelNames.get(provider + '\n' + id), id),
      }))
      if (model.length > 0 && !modelOptions.some(option => option.id === model)) {
        const allowed = allowedRoutes === null || allowedRoutes.some(route => route.provider === provider && route.model === model)
        modelOptions.push({ id: model, label: `${model} — ${allowed ? t('notInCatalog') : t('notAllowed')}` })
      }
      const routeAllowedByPolicy = (providerId, modelId) => allowedRoutes === null
        || allowedRoutes.some(route => route.provider === providerId && route.model === modelId)
      const fallbackProviderOptions = [
        { id: '', label: t('followPrimaryProvider', { provider: provider.length > 0 ? provider : '—' }) },
        ...allowedProviderOptions,
      ]
      if (fallbackProviderChoice.length > 0 && !allowedProviderOptions.some(option => option.id === fallbackProviderChoice)) {
        const label = allowedProviders !== null && !allowedProviders.has(fallbackProviderChoice) ? t('notAllowed') : t('notInCatalog')
        fallbackProviderOptions.push({ id: fallbackProviderChoice, label: `${fallbackProviderChoice} — ${label}` })
      }
      const fallbackCandidates = modelsFor(fallbackProvider)
        .filter(id => !(fallbackProvider === provider && id === model))
      const fallbackOptions = [
        { id: '', label: t('noFallback') },
        ...fallbackCandidates.map(id => ({ id, label: optionLabel(modelNames.get(fallbackProvider + '\n' + id), id) })),
      ]
      if (fallback.length > 0 && !fallbackOptions.some(option => option.id === fallback)) {
        const reason = fallbackProvider === provider && fallback === model
          ? t('sameAsPrimary')
          : routeAllowedByPolicy(fallbackProvider, fallback) ? t('notInCatalog') : t('notAllowed')
        fallbackOptions.push({ id: fallback, label: `${fallback} — ${reason}` })
      }

      let validationKey = provider.length === 0 || model.length === 0
        ? 'required'
        : (!ID_PATTERN.test(provider) || !ID_PATTERN.test(model)) ? 'invalid'
          : !routeAllowedByPolicy(provider, model) ? 'routeNotAllowed' : null
      if (validationKey === null && fallback.length > 0) {
        if (!ID_PATTERN.test(fallbackProvider) || !ID_PATTERN.test(fallback)) validationKey = 'invalid'
        else if (!routeAllowedByPolicy(fallbackProvider, fallback)) validationKey = 'routeNotAllowed'
        else if (fallbackProvider === provider && fallback === model) validationKey = 'fallbackSameAsPrimary'
      }
      const dirty = provider !== hostProvider || model !== hostModel
        || fallbackProviderChoice !== hostFallbackProviderRaw || fallback !== hostFallback
      const saving = status === 'saving'
      const disabled = !writable || saving
      const canSave = dirty && validationKey === null && !disabled

      const editProvider = next => {
        setStatus('idle')
        setDraftProvider(next)
      }
      const editFallbackProvider = next => {
        setStatus('idle')
        setDraftFallbackProvider(next)
      }
      const editFallbackModel = next => {
        setStatus('idle')
        setDraftFallback(next)
      }
      const editModel = next => {
        setStatus('idle')
        setDraftModel(next)
        if (draftFallback.trim().length > 0 && fallbackProvider === provider && draftFallback.trim() === next.trim()) {
          setDraftFallback('')
        }
      }
      const changeProvider = next => {
        setStatus('idle')
        setDraftProvider(next)
        const models = modelsFor(next)
        const nextModel = models.length === 0 ? '' : (models.includes(model) ? model : models[0])
        setDraftModel(nextModel)
        if (draftFallback.trim().length > 0) {
          const nextFallbackProvider = fallbackProviderChoice.length > 0 ? fallbackProviderChoice : next
          const backupModels = modelsFor(nextFallbackProvider).filter(id => !(nextFallbackProvider === next && id === nextModel))
          if (!backupModels.includes(draftFallback.trim())) setDraftFallback(backupModels[0] ?? '')
        }
      }
      const changeFallbackProvider = next => {
        setStatus('idle')
        setDraftFallbackProvider(next)
        if (draftFallback.trim().length > 0) {
          const nextProvider = next.trim().length > 0 ? next.trim() : provider
          const backupModels = modelsFor(nextProvider).filter(id => !(nextProvider === provider && id === model))
          if (!backupModels.includes(draftFallback.trim())) setDraftFallback(backupModels[0] ?? '')
        }
      }

      const save = async () => {
        if (!canSave) return
        setStatus('saving')
        let landed = false
        const operations = [
          { op: 'set', path: ['reviewProvider'], value: provider },
          { op: 'set', path: ['reviewModel'], value: model },
          fallbackProviderChoice.length > 0
            ? { op: 'set', path: ['reviewFallbackProvider'], value: fallbackProviderChoice }
            : { op: 'unset', path: ['reviewFallbackProvider'] },
          fallback.length > 0
            ? { op: 'set', path: ['reviewFallbackModel'], value: fallback }
            : { op: 'unset', path: ['reviewFallbackModel'] },
        ]
        try {
          landed = await settingsForm.mutate(operations, snapshot.revision)
        } catch {
          landed = false
        }
        if (landed) {
          setSavedRoute({ provider, model, fallbackProvider, fallbackModel: fallback })
          setDraftProvider(provider)
          setDraftModel(model)
          setDraftFallbackProvider(fallbackProviderChoice)
          setDraftFallback(fallback)
          setStatus('saved')
        } else {
          setStatus('failed')
        }
      }

      // One status line: errors first, then progress/success, then the route
      // in effect. A failed save stays visible until the next edit.
      let statusText = ''
      let tone = 'muted'
      if (status === 'saving') {
        statusText = t('saving')
      } else if (status === 'failed') {
        statusText = t('failed')
        tone = 'error'
      } else if (validationKey !== null) {
        statusText = t(validationKey)
        tone = 'error'
      } else if (!writable) {
        statusText = t('readOnly')
      } else if (status === 'saved' && savedRoute !== null) {
        statusText = savedRoute.fallbackModel.length > 0 ? t('savedWithFallback', savedRoute) : t('saved', savedRoute)
        tone = 'success'
      } else if (dirty) {
        statusText = t('unsaved')
      } else {
        statusText = hostFallback.length > 0
          ? t('currentWithFallback', {
            provider: hostProvider, model: hostModel, fallbackProvider: hostFallbackProvider, fallbackModel: hostFallback,
          })
          : t('current', { provider: hostProvider, model: hostModel })
      }

      const providerControlId = uid + '-provider'
      const modelControlId = uid + '-model'
      const fallbackProviderControlId = uid + '-fallback-provider'
      const fallbackModelControlId = uid + '-fallback-model'
      const providerListId = uid + '-providers'
      const modelListId = uid + '-models'
      const fallbackProviderListId = uid + '-fallback-providers'
      const fallbackModelListId = uid + '-fallback-models'

      let providerControl
      let modelControl
      let fallbackProviderControl
      let fallbackModelControl
      let datalists = null
      if (!manualMode) {
        providerControl = h('select', {
          id: providerControlId, className: 'dsh100x-control', value: draftProvider,
          disabled, spellCheck: false, onChange: event => changeProvider(event.target.value),
        }, providerOptions.map(option => h('option', { key: option.id, value: option.id }, option.label)))
        const hasModel = modelOptions.length > 0
        modelControl = h('select', {
          id: modelControlId, className: 'dsh100x-control', value: hasModel ? draftModel : '',
          disabled: disabled || !hasModel, spellCheck: false, onChange: event => editModel(event.target.value),
        }, hasModel
          ? modelOptions.map(option => h('option', { key: option.id, value: option.id }, option.label))
          : h('option', { value: '' }, t('noModels')))
        fallbackProviderControl = h('select', {
          id: fallbackProviderControlId, className: 'dsh100x-control', value: draftFallbackProvider.trim(),
          disabled, spellCheck: false,
          onChange: event => changeFallbackProvider(event.target.value),
        }, fallbackProviderOptions.map(option => h('option', { key: option.id, value: option.id }, option.label)))
        fallbackModelControl = h('select', {
          id: fallbackModelControlId, className: 'dsh100x-control', value: draftFallback.trim(),
          disabled, spellCheck: false,
          onChange: event => editFallbackModel(event.target.value),
        }, fallbackOptions.map(option => h('option', { key: option.id, value: option.id }, option.label)))
      } else {
        const allModels = []
        const seen = new Set()
        if (allowedRoutes !== null) {
          for (const route of allowedRoutes) {
            const key = route.provider + '\n' + route.model
            if (!seen.has(key)) {
              seen.add(key)
              allModels.push({ id: route.model, name: modelNames.get(key) })
            }
          }
        } else {
          for (const group of groups) {
            for (const item of Array.isArray(group.models) ? group.models : []) {
              if (!seen.has(item.id)) {
                seen.add(item.id)
                allModels.push(item)
              }
            }
          }
        }
        providerControl = h('input', {
          id: providerControlId, className: 'dsh100x-control', type: 'text', value: draftProvider,
          list: providerListId, placeholder: 'opendesign', autoComplete: 'off', spellCheck: false,
          disabled, onChange: event => editProvider(event.target.value),
        })
        modelControl = h('input', {
          id: modelControlId, className: 'dsh100x-control', type: 'text', value: draftModel,
          list: modelListId, placeholder: 'deepseek-v4.1-flash-eco', autoComplete: 'off', spellCheck: false,
          disabled, onChange: event => editModel(event.target.value),
        })
        fallbackProviderControl = h('input', {
          id: fallbackProviderControlId, className: 'dsh100x-control', type: 'text', value: draftFallbackProvider,
          list: fallbackProviderListId, placeholder: t('followPrimaryShort'), autoComplete: 'off', spellCheck: false,
          disabled, onChange: event => editFallbackProvider(event.target.value),
        })
        fallbackModelControl = h('input', {
          id: fallbackModelControlId, className: 'dsh100x-control', type: 'text', value: draftFallback,
          list: fallbackModelListId, placeholder: t('none'), autoComplete: 'off', spellCheck: false,
          disabled, onChange: event => editFallbackModel(event.target.value),
        })
        datalists = h(React.Fragment, null,
          h('datalist', { id: providerListId }, providerOptions.map(option => h('option', { key: option.id, value: option.id }, option.label))),
          h('datalist', { id: modelListId }, allModels.map(item => h('option', { key: item.id, value: item.id }, optionLabel(item.name, item.id)))),
          h('datalist', { id: fallbackProviderListId }, fallbackProviderOptions.filter(option => option.id.length > 0)
            .map(option => h('option', { key: option.id, value: option.id }, option.label))),
          h('datalist', { id: fallbackModelListId }, fallbackCandidates.map(id => h('option', { key: id, value: id },
            optionLabel(modelNames.get(fallbackProvider + '\n' + id), id)))))
      }

      const header = h('div', { className: 'dsh100x-headrow' },
        h('div', null,
          h('h4', { className: 'dsh100x-title' }, t('title')),
          h('p', { className: 'dsh100x-desc' }, t('description'))),
        catalog.status === 'ready'
          ? h('button', {
            type: 'button', className: 'dsh100x-link', disabled: saving,
            onClick: () => { setStatus('idle'); setManual(current => !current) },
          }, t(manual ? 'catalog' : 'manual'))
          : null)

      const catalogNotice = failedCatalog
        ? h('p', { className: 'dsh100x-hint' },
          t('catalogError') + ' ',
          h('button', {
            type: 'button', className: 'dsh100x-link', disabled: saving,
            onClick: () => setCatalogReload(count => count + 1),
          }, t('retry')))
        : null

      const builderBlock = h('div', { className: 'dsh100x-builder' },
        h('div', { className: 'dsh100x-builder-head' },
          h('h5', { className: 'dsh100x-builder-title' }, t('builderTitle')),
          h('span', { className: 'dsh100x-badge' }, t('builderBadge'))),
        h('p', { className: 'dsh100x-hint' }, t('builderDesc')),
        h('div', { className: 'dsh100x-readonly-row' },
          h('div', { className: 'dsh100x-readonly-item' },
            h('span', null, t('builderProvider')),
            h('span', { className: 'dsh100x-readonly-value' }, hostBuilderProvider.length > 0 ? hostBuilderProvider : '—')),
          h('div', { className: 'dsh100x-readonly-item' },
            h('span', null, t('builderModel')),
            h('span', { className: 'dsh100x-readonly-value' }, hostBuilderModel.length > 0 ? hostBuilderModel : '—'))))

      const fields = h('div', { className: 'dsh100x-grid' },
        h('div', { className: 'dsh100x-field' },
          h('label', { className: 'dsh100x-label', htmlFor: providerControlId }, t('provider')),
          providerControl,
          h('p', { className: 'dsh100x-hint' }, t('providerHint'))),
        h('div', { className: 'dsh100x-field' },
          h('label', { className: 'dsh100x-label', htmlFor: modelControlId }, t('model')),
          modelControl,
          h('p', { className: 'dsh100x-hint' }, t('modelHint'))))

      const fallbackBlock = h('div', { className: 'dsh100x-fallback' },
        h('h5', { className: 'dsh100x-builder-title' }, t('fallbackTitle')),
        h('div', { className: 'dsh100x-grid' },
          h('div', { className: 'dsh100x-field' },
            h('label', { className: 'dsh100x-label', htmlFor: fallbackProviderControlId }, t('fallbackProvider')),
            fallbackProviderControl,
            h('p', { className: 'dsh100x-hint' }, t('fallbackProviderHint'))),
          h('div', { className: 'dsh100x-field' },
            h('label', { className: 'dsh100x-label', htmlFor: fallbackModelControlId }, t('fallbackModel')),
            fallbackModelControl,
            h('p', { className: 'dsh100x-hint' }, t('fallbackModelHint')))),
        h('p', { className: 'dsh100x-hint' }, t('fallbackHint')),
        fallbackCandidates.length === 0 && fallback.length === 0
          ? h('p', { className: 'dsh100x-hint' }, t('noFallbackOption'))
          : null)

      const footer = h('div', { className: 'dsh100x-foot' },
        h('p', { className: 'dsh100x-status', 'data-tone': tone, role: 'status', 'aria-live': 'polite' }, statusText),
        h('button', {
          type: 'button', className: 'dsh100x-save', disabled: !canSave,
          onClick: () => { void save() },
        }, saving ? t('saving') : t('save')))

      return h(React.Fragment, null,
        h(Styles),
        h('div', { className: 'dsh100x-settings' }, header, catalogNotice, builderBlock, fields, fallbackBlock, datalists, footer))
    }

    return {
      inject: ['slots', 'locale', 'configForms', 'remote', 'remote.models'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'dsh-100x: dictionaries')
        const settingsForm = ctx.configForms.get(ENTRY_NS)
        const policyForm = ctx.configForms.get('subagent-model-selection-settings')
        // Register the form while the Host serves its settings namespace; the
        // ledger then shows this bundle as configured on its own page.
        ctx.effect(() => ctx.configForms.whileServed([ENTRY_NS], () =>
          ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
            name: 'plugins.bundle.config',
            key: PACKAGE,
            locale: NS,
            inject: () => ({ t, settingsForm, policyForm, remote: ctx.remote }),
          }, ReviewModelCard))), 'dsh-100x: bundle configuration page')
      },
    }
  },
})
