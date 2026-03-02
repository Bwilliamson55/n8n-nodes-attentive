import type { INodeProperties } from 'n8n-workflow';
import { accountField, apiKeyOverrideField } from './helpers';

export const accountOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['account'] } },
		options: [
			{
				name: 'Get Info',
				value: 'getInfo',
				description: 'Get account information (also useful for testing credentials)',
				action: 'Get account info',
			},
		],
		default: 'getInfo',
	},
];

export const accountFields: INodeProperties[] = [
	{
		...accountField,
		displayOptions: { show: { resource: ['account'] } },
	} as INodeProperties,
	{
		...apiKeyOverrideField,
		displayOptions: { show: { resource: ['account'] } },
	} as INodeProperties,
];
