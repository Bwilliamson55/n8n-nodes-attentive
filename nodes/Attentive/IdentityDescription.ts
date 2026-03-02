import type { INodeProperties } from 'n8n-workflow';
import { accountField, apiKeyOverrideField, emailField, phoneField } from './helpers';

export const identityOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['identity'] } },
		options: [
			{
				name: 'Associate',
				value: 'associate',
				description: 'Associate user identifiers (link phone, email, client IDs)',
				action: 'Associate user identifiers',
			},
		],
		default: 'associate',
	},
];

export const identityFields: INodeProperties[] = [
	{
		...accountField,
		displayOptions: { show: { resource: ['identity'] } },
	} as INodeProperties,
	{
		...apiKeyOverrideField,
		displayOptions: { show: { resource: ['identity'] } },
	} as INodeProperties,
	{
		...emailField,
		displayOptions: { show: { resource: ['identity'], operation: ['associate'] } },
		description: 'User email to associate',
	} as INodeProperties,
	{
		...phoneField,
		displayOptions: { show: { resource: ['identity'], operation: ['associate'] } },
		description: 'User phone to associate',
	} as INodeProperties,
	{
		displayName: 'Client User ID',
		name: 'clientUserId',
		type: 'string',
		displayOptions: { show: { resource: ['identity'], operation: ['associate'] } },
		default: '',
		description: 'Your internal user/customer ID. Required if no customIdentifiers provided.',
	},
	{
		displayName: 'Custom Identifiers (JSON)',
		name: 'customIdentifiers',
		type: 'json',
		displayOptions: { show: { resource: ['identity'], operation: ['associate'] } },
		default: '[]',
		placeholder: '[{"name": "magento_id", "value": "M2-12345"}]',
		description: 'Array of {name, value} pairs for linking custom IDs. If you want to store data about the user, use Custom Attributes instead — this is just for identity linking.',
	},
];
