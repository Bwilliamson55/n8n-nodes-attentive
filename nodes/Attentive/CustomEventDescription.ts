import type { INodeProperties } from 'n8n-workflow';
import { accountField, apiKeyOverrideField, emailField, phoneField } from './helpers';

export const customEventOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['customEvent'] } },
		options: [
			{
				name: 'Send',
				value: 'send',
				description: 'Send a custom event to Attentive',
				action: 'Send a custom event',
			},
		],
		default: 'send',
	},
];

export const customEventFields: INodeProperties[] = [
	{
		...accountField,
		displayOptions: { show: { resource: ['customEvent'] } },
	} as INodeProperties,
	{
		...apiKeyOverrideField,
		displayOptions: { show: { resource: ['customEvent'] } },
	} as INodeProperties,
	{
		...emailField,
		displayOptions: { show: { resource: ['customEvent'], operation: ['send'] } },
		description: 'User email. At least one of email or phone is required.',
	} as INodeProperties,
	{
		...phoneField,
		displayOptions: { show: { resource: ['customEvent'], operation: ['send'] } },
	} as INodeProperties,
	{
		displayName: 'Event Type',
		name: 'eventType',
		type: 'string',
		required: true,
		displayOptions: { show: { resource: ['customEvent'], operation: ['send'] } },
		default: '',
		placeholder: 'Order Success - mishimoto.com',
		description: 'The event name — this is what you match on in Attentive\'s journey builder. Case-sensitive!',
	},
	{
		displayName: 'Properties (JSON)',
		name: 'properties',
		type: 'json',
		displayOptions: { show: { resource: ['customEvent'], operation: ['send'] } },
		default: '{}',
		description: 'Event data as key-value pairs. Nested objects and arrays get auto-stringified since Attentive only accepts flat values here.',
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: { resource: ['customEvent'], operation: ['send'] } },
		options: [
			{
				displayName: 'Flatten Properties',
				name: 'flattenProperties',
				type: 'boolean',
				default: true,
				description: 'Whether to auto-stringify nested objects and arrays. Turn this off only if your properties are already flat — Attentive rejects anything nested.',
			},
			{
				displayName: 'Media URL',
				name: 'mediaUrl',
				type: 'string',
				default: '',
				description: 'Image URL for MMS messages',
			},
			{
				displayName: 'External Event ID',
				name: 'externalEventId',
				type: 'string',
				default: '',
				description: 'Unique ID (UUID recommended) for deduplication',
			},
			{
				displayName: 'Occurred At',
				name: 'occurredAt',
				type: 'string',
				default: '',
				placeholder: '2026-03-02T12:00:00Z',
				description: 'ISO 8601 timestamp for when the event happened. Heads up: anything older than 12 hours won\'t trigger Journeys.',
			},
		],
	},
];
