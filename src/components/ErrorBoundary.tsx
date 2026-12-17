import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Непредвиденная ошибка приложения',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  private handleReload = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#100f0c] text-[#f3ecdd] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#17130f] border border-[#745b36] rounded-xl p-8 space-y-5">
            <div className="flex items-center gap-3 text-[#f1d581]">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h1 className="font-display text-2xl font-semibold tracking-tight text-[#f3ecdd]">
                Сбой работы интерфейса
              </h1>
            </div>
            <p className="text-sm text-[#c9bdab] leading-relaxed">
              Возникла ошибка при обращении к данным или отрисовке раздела. Попробуйте обновить страницу.
            </p>
            <div className="bg-[#100f0c] border border-[#59452b] rounded-lg p-3 text-xs font-mono text-[#a8987c] break-words max-h-36 overflow-auto">
              {this.state.errorMessage}
            </div>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#d8ad48] hover:bg-[#f1d581] text-[#211810] text-sm font-bold transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Перезагрузить страницу
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
