/** Stop protected reads and discard their cache before clearing the session. */
export async function signOutAndClearSession({
  cancelQueries,
  clearQueries,
  signOut,
  navigateToAuth,
}: {
  cancelQueries: () => Promise<unknown>;
  clearQueries: () => void;
  signOut: () => Promise<{ error: { message: string } | null }>;
  navigateToAuth: () => Promise<unknown>;
}): Promise<void> {
  await cancelQueries();
  clearQueries();
  const { error } = await signOut();
  if (error) throw new Error(error.message);
  await navigateToAuth();
}