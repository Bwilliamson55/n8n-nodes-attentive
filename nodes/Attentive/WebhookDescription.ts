import type { INodeProperties } from 'n8n-workflow';
import { accountField, apiKeyOverrideField } from './helpers';

export const webhookOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['webhook'] } },
		options: [
			{
				name: 'List',
				value: 'list',
				description: 'List all webhooks',
				action: 'List webhooks',
			},
			{
				name: 'Create',
				value: 'create',
				description: 'Create a webhook',
				action: 'Create a webhook',
			},
			{
				name: 'Update',
				value: 'update',
				description: 'Update a webhook',
				action: 'Update a webhook',
			},
			{
				name: 'Delete',
				value: 'delete',
				description: 'Delete a webhook',
				action: 'Delete a webhook',
			},
		],
		default: 'list',
	},
];

export const webhookFields: INodeProperties[] = [
	{
		...accountField,
		displayOptions: { show: { resource: ['webhook'] } },
	} as INodeProperties,
	{
		...apiKeyOverrideField,
		displayOptions: { show: { resource: ['webhook'] } },
	} as INodeProperties,

	// ------ Webhook ID (update/delete) ------
	{
		displayName: 'Webhook ID',
		name: 'webhookId',
		type: 'string',
		required: true,
		displayOptions: { show: { resource: ['webhook'], operation: ['update', 'delete'] } },
		default: '',
		description: 'ID of the webhook to update or delete',
	},

	// ------ Create/Update fields ------
	{
		displayName: 'Callback URL',
		name: 'callbackUrl',
		type: 'string',
		required: true,
		displayOptions: { show: { resource: ['webhook'], operation: ['create', 'update'] } },
		default: '',
		placeholder: 'https://your-server.com/webhook',
		description: 'URL to receive webhook events',
	},
	{
		displayName: 'Event Type',
		name: 'webhookEventType',
		type: 'options',
		required: true,
		displayOptions: { show: { resource: ['webhook'], operation: ['create', 'update'] } },
		options: [
			{ name: 'SMS Subscribed', value: 'sms.subscribed' },
			{ name: 'SMS Sent', value: 'sms.sent' },
			{ name: 'SMS Link Click', value: 'sms.message_link_click' },
			{ name: 'Email Subscribed', value: 'email.subscribed' },
			{ name: 'Email Unsubscribed', value: 'email.unsubscribed' },
			{ name: 'Email Link Click', value: 'email.message_link_click' },
			{ name: 'Email Opened', value: 'email.opened' },
			{ name: 'Custom Attribute Set', value: 'custom_attribute.set' },
		],
		default: 'sms.subscribed',
		description: 'The event type to subscribe to',
	},
	{
		displayName: 'Status',
		name: 'webhookStatus',
		type: 'options',
		displayOptions: { show: { resource: ['webhook'], operation: ['create', 'update'] } },
		options: [
			{ name: 'Active', value: 'ACTIVE' },
			{ name: 'Disabled', value: 'DISABLED' },
		],
		default: 'ACTIVE',
	},
];
