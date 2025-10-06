/**
 * zkSync utility functions for NestJS
 * Works in CommonJS mode by using dynamic imports.
 */

export async function getZkSyncProvider() {
  const { Provider, types } = await import('zksync-ethers');
  return Provider.getDefaultProvider(types.Network.Sepolia);
}

/**
 * Dynamically imports `isMessageSignatureCorrect` from zkSync utils.
 */
export async function isZkMessageSignatureCorrect(
  message: string,
  signature: string,
  address: string,
): Promise<boolean> {
  const { isMessageSignatureCorrect } = await import(
    'zksync-ethers/build/utils'
  );

  const { Provider, types } = await import('zksync-ethers');
  const provider = Provider.getDefaultProvider(types.Network.Sepolia);

  return isMessageSignatureCorrect(provider, message, signature, address);
}
