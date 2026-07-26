import colors from '@/constants/colors';

/**
 * MV Player always uses the AMOLED dark theme.
 * Returns all dark palette tokens plus radius.
 */
export function useColors() {
  return { ...colors.dark, radius: colors.radius };
}
