import { queryOptions } from '@tanstack/react-query';
import { listUsers } from './users.functions';
export const usersOptions = () => queryOptions({ queryKey: ['admin-users'], queryFn: () => listUsers() });
