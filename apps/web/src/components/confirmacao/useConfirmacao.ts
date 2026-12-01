import { useCallback, useEffect, useRef, useState } from "react";
import type { DadosConfirmacao } from "./Confirmacao";

export function useConfirmacao() {
  const [confirmacao, setConfirmacao] =
    useState<DadosConfirmacao>();

  const resolver = useRef<((valor: boolean) => void) | null>(null);

  const finalizar = useCallback((resultado: boolean) => {
    const atual = resolver.current;

    resolver.current = null;
    setConfirmacao(undefined);

    atual?.(resultado);
  }, []);

  const solicitarConfirmacao = useCallback(
    (dados: DadosConfirmacao): Promise<boolean> => {
      if (resolver.current) {
        return Promise.resolve(false);
      }

      return new Promise<boolean>(resolve => {
        resolver.current = resolve;
        setConfirmacao(dados);
      });
    },
    []
  );

  useEffect(() => {
    return () => {
      const atual = resolver.current;
      resolver.current = null;
      atual?.(false);
    };
  }, []);

  return {
    confirmacao,
    solicitarConfirmacao,
    finalizar
  };
}
