import type { INodeProperties } from 'n8n-workflow';
import { accountField, apiKeyOverrideField, emailField, phoneField } from './helpers';

export const subscriberOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['subscriber'] } },
		options: [
			{
				name: 'Subscribe',
				value: 'subscribe',
				description: 'Opt a user in to SMS or email',
				action: 'Subscribe a user',
			},
			{
				name: 'Get Eligibility',
				value: 'getEligibility',
				description: 'Check if a user can be subscribed and what they\'re already on',
				action: 'Get subscription eligibility',
			},
			{
				name: 'Unsubscribe',
				value: 'unsubscribe',
				description: 'Remove a user from one or all subscription types',
				action: 'Unsubscribe a user',
			},
		],
		default: 'subscribe',
	},
];

export const subscriberFields: INodeProperties[] = [
	// ------ Shared fields ------
	{
		...accountField,
		displayOptions: { show: { resource: ['subscriber'] } },
	} as INodeProperties,
	{
		...apiKeyOverrideField,
		displayOptions: { show: { resource: ['subscriber'] } },
	} as INodeProperties,

	// ------ Subscribe fields ------
	{
		...emailField,
		displayOptions: { show: { resource: ['subscriber'], operation: ['subscribe'] } },
		description: 'Subscriber email address. At least one of email or phone is required.',
	} as INodeProperties,
	{
		...phoneField,
		displayOptions: { show: { resource: ['subscriber'], operation: ['subscribe'] } },
		description: 'Subscriber phone (auto-formatted to E.164). At least one of email or phone is required.',
	} as INodeProperties,
	{
		displayName: 'Subscription Type',
		name: 'subscriptionType',
		type: 'options',
		displayOptions: { show: { resource: ['subscriber'], operation: ['subscribe'] } },
		options: [
			{ name: 'Marketing', value: 'MARKETING' },
			{ name: 'Transactional', value: 'TRANSACTIONAL' },
		],
		default: 'MARKETING',
		description: 'Marketing = promos and campaigns. Transactional = order confirmations, shipping updates, etc.',
	},
	{
		displayName: 'Sign-Up Source ID',
		name: 'signUpSourceId',
		type: 'string',
		displayOptions: { show: { resource: ['subscriber'], operation: ['subscribe'] } },
		default: '',
		description: 'Attentive sign-up unit ID. When set, this takes priority over the subscription type and locale fields.',
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: { resource: ['subscriber'], operation: ['subscribe'] } },
		options: [
			{
				displayName: 'Locale',
				name: 'locale',
				type: 'string',
				default: 'en-US',
				description: 'Locale for the subscription (e.g. en-US). Only used when Sign-Up Source ID is empty.',
			},
			{
				displayName: 'Client User ID',
				name: 'clientUserId',
				type: 'string',
				default: '',
				description: 'Your internal user/customer ID for identity resolution',
			},
			{
				displayName: 'Custom Identifiers (JSON)',
				name: 'customIdentifiers',
				type: 'json',
				default: '[]',
				description: 'Array of {name, value} objects for additional identity resolution',
			},
		],
	},

	// ------ Get Eligibility fields ------
	{
		...emailField,
		required: true,
		displayOptions: { show: { resource: ['subscriber'], operation: ['getEligibility'] } },
		description: 'Email to check eligibility for. The subscriptions endpoint accepts email as a query parameter.',
	} as INodeProperties,

	// ------ Unsubscribe fields ------
	{
		...emailField,
		displayOptions: { show: { resource: ['subscriber'], operation: ['unsubscribe'] } },
		description: 'Subscriber email. Email only matches email subscriptions.',
	} as INodeProperties,
	{
		...phoneField,
		displayOptions: { show: { resource: ['subscriber'], operation: ['unsubscribe'] } },
		description: 'Subscriber phone. Phone only matches SMS subscriptions.',
	} as INodeProperties,
	{
		displayName: 'Unsubscribe From',
		name: 'unsubscribeFrom',
		type: 'options',
		displayOptions: { show: { resource: ['subscriber'], operation: ['unsubscribe'] } },
		options: [
			{
				name: 'All Subscriptions',
				value: 'all',
				description: 'Unsubscribe from everything (WARNING: removes all subscriptions)',
			},
			{ name: 'Marketing - Text', value: 'MARKETING_TEXT' },
			{ name: 'Marketing - Email', value: 'MARKETING_EMAIL' },
			{ name: 'Transactional - Text', value: 'TRANSACTIONAL_TEXT' },
			{ name: 'Transactional - Email', value: 'TRANSACTIONAL_EMAIL' },
		],
		default: 'MARKETING_TEXT',
		description: 'Pick a specific subscription to remove, or "All" to opt out of everything. Be careful with "All" — Attentive treats an empty subscriptions array as a full opt-out.',
	},
];
