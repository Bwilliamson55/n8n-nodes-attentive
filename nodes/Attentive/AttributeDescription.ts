import type { INodeProperties } from 'n8n-workflow';
import { accountField, apiKeyOverrideField, emailField, phoneField } from './helpers';

export const attributeOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['customAttribute'] } },
		options: [
			{
				name: 'Set',
				value: 'set',
				description: 'Create or update custom attributes on a subscriber',
				action: 'Set custom attributes',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get custom attributes for a subscriber',
				action: 'Get custom attributes',
			},
		],
		default: 'set',
	},
];

export const attributeFields: INodeProperties[] = [
	{
		...accountField,
		displayOptions: { show: { resource: ['customAttribute'] } },
	} as INodeProperties,
	{
		...apiKeyOverrideField,
		displayOptions: { show: { resource: ['customAttribute'] } },
	} as INodeProperties,

	// Set & Get both need user identification — but ONLY one of email/phone (API rejects both)
	{
		...emailField,
		displayOptions: { show: { resource: ['customAttribute'] } },
		description: 'Subscriber email. For attributes, you need to provide one of email or phone — not both (Attentive will reject it).',
	} as INodeProperties,
	{
		...phoneField,
		displayOptions: { show: { resource: ['customAttribute'] } },
		description: 'Subscriber phone. Provide either this or email — Attentive\'s attributes endpoint doesn\'t accept both at once.',
	} as INodeProperties,

	// ------ Set fields ------
	{
		displayName: 'Properties (JSON)',
		name: 'properties',
		type: 'json',
		required: true,
		displayOptions: { show: { resource: ['customAttribute'], operation: ['set'] } },
		default: '{}',
		placeholder: '{"loyalty_tier": "Gold", "favorite_color": "Blue"}',
		description: 'Attribute data as key-value pairs. Keep values as strings, numbers, or booleans — Attentive doesn\'t support arrays here. Key names max out at 200 characters.',
	},
];
