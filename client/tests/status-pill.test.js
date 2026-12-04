import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import StatusPill from '../src/components/StatusPill.vue';

describe('StatusPill', () => {
  it('renders the status text', () => {
    const wrapper = mount(StatusPill, { props: { status: 'In Progress' } });
    expect(wrapper.text()).toBe('In Progress');
  });

  it('adds a class derived from the status', () => {
    const wrapper = mount(StatusPill, { props: { status: 'In Progress' } });
    expect(wrapper.classes()).toContain('in-progress');
  });
});
