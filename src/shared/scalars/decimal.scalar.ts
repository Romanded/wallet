import { GraphQLScalarType, Kind, ValueNode } from 'graphql';
import { Prisma } from '../../generated/prisma/client.js';

const serializeDecimal = (value: unknown): string => {
  if (value === null || value === undefined) {
    return new Prisma.Decimal(0).toFixed(2);
  }
  return new Prisma.Decimal(value as Prisma.Decimal).toFixed(2);
};

const parseDecimal = (value: unknown): Prisma.Decimal => {
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new Error('Decimal must be passed as a string or number');
  }
  try {
    return new Prisma.Decimal(value);
  } catch {
    throw new Error(`Invalid Decimal value: ${String(value)}`);
  }
};

const parseLiteralDecimal = (ast: ValueNode): Prisma.Decimal | null => {
  if (ast.kind === Kind.STRING || ast.kind === Kind.INT || ast.kind === Kind.FLOAT) {
    return new Prisma.Decimal(ast.value);
  }
  return null;
};

export const DecimalScalar = new GraphQLScalarType({
  name: 'Decimal',
  serialize: serializeDecimal,
  parseValue: parseDecimal,
  parseLiteral: parseLiteralDecimal,
});
