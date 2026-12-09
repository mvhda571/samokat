import { QueryFailedError } from 'typeorm';

export function isUniqueViolation(error: unknown): boolean {
  if (!(error instanceof QueryFailedError)) {
    return false;
  }
  const driverError: unknown = error.driverError;
  if (typeof driverError !== 'object' || driverError === null) {
    return false;
  }
  if (!('code' in driverError)) {
    return false;
  }
  return driverError.code === 'SQLITE_CONSTRAINT_UNIQUE';
}
