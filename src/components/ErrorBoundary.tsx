import { Component, type ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { hasError: boolean }

const RESET_KEY = 'assounga-error-reload'

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: unknown) {
    console.error('ASSOUNGA SCOLAIRE — erreur inattendue', error)
  }

  componentDidMount() {
    if (sessionStorage.getItem(RESET_KEY) === '1') {
      sessionStorage.removeItem(RESET_KEY)
      this.setState({ hasError: false })
    }
  }

  handleReload = () => {
    sessionStorage.setItem(RESET_KEY, '1')
    window.location.reload()
  }

  handleHome = () => {
    sessionStorage.setItem(RESET_KEY, '1')
    window.location.href = '/'
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="max-w-md w-full card p-8 text-center">
            <div className="w-14 h-14 rounded-full bg-danger-50 text-danger-600 flex items-center justify-center mx-auto mb-4 text-2xl font-bold">!</div>
            <h1 className="text-lg font-bold text-slate-900 mb-2">Oups, une erreur est survenue</h1>
            <p className="text-sm text-slate-500 leading-relaxed mb-6">
              L'affichage de cette page a été interrompu par un problème technique.
              Vos données sont enregistrées et n'ont rien perdu. Vous pouvez réessayer ou revenir à l'accueil.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button onClick={this.handleReload} className="btn-primary px-5 py-2.5 text-sm">
                Réessayer
              </button>
              <button onClick={this.handleHome} className="btn-ghost px-5 py-2.5 text-sm">
                Retour à l'accueil
              </button>
            </div>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
