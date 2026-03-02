import type { INodeProperties } from 'n8n-workflow';
import {
	accountField,
	apiKeyOverrideField,
	emailField,
	phoneField,
} from './helpers';

export const userPropertiesOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['userProperties'] } },
		options: [
			{
				name: 'Upsert User',
				value: 'upsert',
				description:
					'Create or update a user with attributes, subscriptions, and identifiers (V2)',
				action: 'Upsert user (V2)',
			},
		],
		default: 'upsert',
	},
];

export const userPropertiesFields: INodeProperties[] = [
	// Shared auth fields
	{
		...accountField,
		displayOptions: { show: { resource: ['userProperties'] } },
	} as INodeProperties,
	{
		...apiKeyOverrideField,
		displayOptions: { show: { resource: ['userProperties'] } },
	} as INodeProperties,

	// Identifiers
	{
		...emailField,
		displayOptions: {
			show: { resource: ['userProperties'], operation: ['upsert'] },
		},
		description:
			'Primary email identifier for the user. You can combine this with clientUserId or other identifiers.',
	} as INodeProperties,
	{
		...phoneField,
		displayOptions: {
			show: { resource: ['userProperties'], operation: ['upsert'] },
		},
		description:
			'Primary phone identifier for the user. Gets normalized to E.164 before sending.',
	} as INodeProperties,
	{
		displayName: 'Additional Identifiers',
		name: 'identifiers',
		type: 'collection',
		placeholder: 'Add Identifier',
		default: {},
		displayOptions: {
			show: { resource: ['userProperties'], operation: ['upsert'] },
		},
		options: [
			{
				displayName: 'Client User ID',
				name: 'clientUserId',
				type: 'string',
				default: '',
				description:
					'Your own stable customer/user ID. Useful for identity resolution across systems.',
			},
			{
				displayName: 'Shopify ID',
				name: 'shopifyId',
				type: 'string',
				default: '',
				description: 'Shopify customer ID, if applicable.',
			},
			{
				displayName: 'Klaviyo ID',
				name: 'klaviyoId',
				type: 'string',
				default: '',
				description: 'Klaviyo profile ID, if applicable.',
			},
			{
				displayName: 'Custom Identifiers (JSON)',
				name: 'customIdentifiers',
				type: 'json',
				default: '[]',
				description:
					'Array of { "key": string, "value": string } objects. Use this for any other IDs you want Attentive to know about.',
			},
		],
	},

	// Attributes
	{
		displayName: 'Attributes (JSON)',
		name: 'attributes',
		type: 'json',
		default: '{}',
		displayOptions: {
			show: { resource: ['userProperties'], operation: ['upsert'] },
		},
		description:
			'User attributes object, matching the /v2/user/attributes schema. Includes firstName, lastName, demographic, location, locale, and custom attributes.',
		placeholder: `{
  "firstName": "John",
  "lastName": "Smith",
  "custom": {
    "favorite color": "green",
    "lucky number": 7
  }
}`,
	},

	// Subscriptions
	{
		displayName: 'Subscriptions (JSON)',
		name: 'subscriptions',
		type: 'json',
		default: '[]',
		displayOptions: {
			show: { resource: ['userProperties'], operation: ['upsert'] },
		},
		description:
			'Array of subscription objects to opt the user in or update preferences. Each item should follow the /v2/user/attributes subscriptions schema: signUpSourceId or locale + subscriptionType, plus channel and optional singleOptIn.',
		placeholder: `[
  {
    "signUpSourceId": "api-signup-unit-id",
    "channel": "TEXT",
    "subscriptionType": "MARKETING"
  }
]`,
	},
];

